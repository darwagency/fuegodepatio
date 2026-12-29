import { NextRequest, NextResponse } from "next/server";
import { calculateQuote } from "@/lib/cotizador/calculator";
import { parseAndValidateQuoteJson } from "@/lib/cotizador/schema";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { isValidId } from "@/lib/crm/constants";
import { mapPaymentRow } from "@/lib/crm/mappers";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const quoteId = isValidId(rawId);
  if (!quoteId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT id, deal_id, client_id, quote_number, document_json
      FROM quotes
      WHERE id = ${quoteId}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Cotización no encontrada" },
        { status: 404 }
      );
    }

    const q = rows[0] as Record<string, unknown>;
    const dealId = q.deal_id ? Number(q.deal_id) : null;
    if (!dealId) {
      return NextResponse.json(
        { error: "Vincula la cotización a un evento antes de sincronizar cuotas." },
        { status: 400 }
      );
    }

    const validated = parseAndValidateQuoteJson(JSON.stringify(q.document_json));
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const breakdown = calculateQuote(validated.doc);

    // Keep already-paid installments untouched; only replace pending ones linked to this quote
    await sql`
      DELETE FROM payments
      WHERE deal_id = ${dealId}
        AND quote_id = ${quoteId}
        AND status = 'pendiente'
    `;

    const existingPaid = await sql`
      SELECT label, amount_clp FROM payments
      WHERE deal_id = ${dealId} AND status = 'pagado'
    `;
    const paidLabels = new Set(
      existingPaid.map((r) => String(r.label || "").toLowerCase())
    );

    const insertedIds: number[] = [];
    for (const inst of breakdown.installments) {
      if (inst.amount <= 0) continue;
      const label = `Cuota ${inst.index} - ${inst.dueLabel} (${inst.percentage}%)`;
      const isAlreadyPaid = Array.from(paidLabels).some((lbl) =>
        lbl.startsWith(`cuota ${inst.index}`)
      );
      if (isAlreadyPaid) continue;

      const dueDate =
        inst.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(inst.dueDate)
          ? inst.dueDate
          : null;

      const res = await sql`
        INSERT INTO payments (
          deal_id, quote_id, label, percentage, amount_clp, due_date, status, payment_method, notes
        )
        VALUES (
          ${dealId}, ${quoteId}, ${label}, ${inst.percentage}, ${inst.amount},
          ${dueDate}, 'pendiente', 'transferencia',
          ${`Generada desde cotización ${String(q.quote_number)}`}
        )
        RETURNING id
      `;
      insertedIds.push(Number(res[0].id));
    }

    if (q.client_id) {
      await sql`
        INSERT INTO activities (deal_id, client_id, quote_id, type, title, body, created_by_user_id)
        VALUES (
          ${dealId},
          ${Number(q.client_id)},
          ${quoteId},
          'sistema',
          ${`Cuotas sincronizadas desde ${String(q.quote_number)}`},
          ${`Se generaron/actualizaron ${insertedIds.length} cuota(s) pendiente(s).`},
          ${auth.session.id}
        )
      `;
    }

    const updatedPayments = await sql`
      SELECT
        p.*,
        d.title AS deal_title,
        d.event_date AS event_date,
        c.id AS client_id,
        c.name AS client_name,
        c.phone AS client_phone,
        qt.quote_number AS quote_number
      FROM payments p
      INNER JOIN deals d ON d.id = p.deal_id
      INNER JOIN clients c ON c.id = d.client_id
      LEFT JOIN quotes qt ON qt.id = p.quote_id
      WHERE p.deal_id = ${dealId}
      ORDER BY p.due_date ASC NULLS LAST, p.id ASC
    `;

    return NextResponse.json({
      ok: true,
      createdCount: insertedIds.length,
      payments: updatedPayments.map((r) =>
        mapPaymentRow(r as Record<string, unknown>)
      ),
    });
  } catch (err) {
    console.error("Sync payments error:", err);
    return NextResponse.json(
      { error: "No se pudieron sincronizar las cuotas." },
      { status: 500 }
    );
  }
}
