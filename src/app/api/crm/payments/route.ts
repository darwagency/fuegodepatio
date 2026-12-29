import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { mapPaymentRow } from "@/lib/crm/mappers";

const createPaymentSchema = z.object({
  dealId: z.number().int().positive(),
  quoteId: z.number().int().positive().nullable().optional(),
  label: z.string().trim().min(1, "Concepto requerido").max(200),
  percentage: z.number().min(0).max(100).nullable().optional(),
  amountClp: z.number().int().positive("Monto debe ser mayor a 0"),
  dueDate: z.string().nullable().optional(),
  paidAt: z.string().nullable().optional(),
  status: z
    .enum(["pendiente", "pagado", "vencido", "anulado"])
    .optional()
    .default("pendiente"),
  paymentMethod: z
    .enum(["transferencia", "efectivo", "tarjeta", "cheque", "otro"])
    .optional()
    .default("transferencia"),
  reference: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const sp = request.nextUrl.searchParams;
    const status = (sp.get("status") || "").trim();
    const dealIdParam = sp.get("dealId");

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status && status !== "todos") {
      if (status === "vencido") {
        conditions.push(
          `(p.status = 'vencido' OR (p.status = 'pendiente' AND p.due_date < CURRENT_DATE))`
        );
      } else {
        params.push(status);
        conditions.push(`p.status = $${params.length}`);
      }
    }
    if (dealIdParam && Number.isInteger(Number(dealIdParam))) {
      params.push(Number(dealIdParam));
      conditions.push(`p.deal_id = $${params.length}`);
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const sql = getSql();
    const [rows, totalsRows] = await Promise.all([
      sql.query(
        `
          SELECT
            p.*,
            d.title AS deal_title,
            d.event_date AS event_date,
            c.id AS client_id,
            c.name AS client_name,
            c.phone AS client_phone,
            q.quote_number AS quote_number
          FROM payments p
          INNER JOIN deals d ON d.id = p.deal_id
          INNER JOIN clients c ON c.id = d.client_id
          LEFT JOIN quotes q ON q.id = p.quote_id
          ${whereSql}
          ORDER BY
            CASE WHEN p.status = 'pagado' THEN 2 WHEN p.status = 'anulado' THEN 3 ELSE 1 END,
            p.due_date ASC NULLS LAST,
            p.id DESC
        `,
        params
      ),
      sql`
        SELECT
          COALESCE(SUM(CASE WHEN status = 'pagado' THEN amount_clp ELSE 0 END), 0)::bigint AS collected_clp,
          COALESCE(SUM(CASE WHEN status = 'pendiente' AND (due_date IS NULL OR due_date >= CURRENT_DATE) THEN amount_clp ELSE 0 END), 0)::bigint AS pending_clp,
          COALESCE(SUM(CASE WHEN status = 'vencido' OR (status = 'pendiente' AND due_date < CURRENT_DATE) THEN amount_clp ELSE 0 END), 0)::bigint AS overdue_clp
        FROM payments
      `,
    ]);

    const t = totalsRows[0] || {};
    return NextResponse.json({
      payments: rows.map((r) => mapPaymentRow(r as Record<string, unknown>)),
      summary: {
        collectedClp: Number(t.collected_clp || 0),
        pendingClp: Number(t.pending_clp || 0),
        overdueClp: Number(t.overdue_clp || 0),
      },
    });
  } catch (err) {
    console.error("List payments error:", err);
    return NextResponse.json(
      { error: "No se pudieron cargar los pagos." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createPaymentSchema.safeParse(body);
    if (!parsed.success) {
      metric("crm.payments.recorded", 1, { action: "create", outcome: "invalid" });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const sql = getSql();
    const dueDate =
      d.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(d.dueDate) ? d.dueDate : null;
    const paidAt =
      d.status === "pagado"
        ? d.paidAt
          ? new Date(d.paidAt).toISOString()
          : new Date().toISOString()
        : null;

    const dealRows = await sql`
      SELECT id, client_id FROM deals WHERE id = ${d.dealId} LIMIT 1
    `;
    if (dealRows.length === 0) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }

    const inserted = await sql`
      INSERT INTO payments (
        deal_id, quote_id, label, percentage, amount_clp,
        due_date, paid_at, status, payment_method, reference, notes
      )
      VALUES (
        ${d.dealId}, ${d.quoteId ?? null}, ${d.label}, ${d.percentage ?? null}, ${d.amountClp},
        ${dueDate}, ${paidAt}, ${d.status}, ${d.paymentMethod}, ${d.reference}, ${d.notes}
      )
      RETURNING id
    `;

    if (d.status === "pagado") {
      await sql`
        INSERT INTO activities (deal_id, client_id, quote_id, type, title, body, created_by_user_id)
        VALUES (
          ${d.dealId},
          ${Number(dealRows[0].client_id)},
          ${d.quoteId ?? null},
          'sistema',
          ${`Pago registrado: ${d.label}`},
          ${`$${d.amountClp.toLocaleString("es-CL")} · ${d.paymentMethod}${d.reference ? ` · Ref: ${d.reference}` : ""}`},
          ${auth.session.id}
        )
      `;
    }

    const fullRows = await sql`
      SELECT
        p.*,
        d.title AS deal_title,
        d.event_date AS event_date,
        c.id AS client_id,
        c.name AS client_name,
        c.phone AS client_phone,
        q.quote_number AS quote_number
      FROM payments p
      INNER JOIN deals d ON d.id = p.deal_id
      INNER JOIN clients c ON c.id = d.client_id
      LEFT JOIN quotes q ON q.id = p.quote_id
      WHERE p.id = ${Number(inserted[0].id)}
      LIMIT 1
    `;

    metric("crm.payments.recorded", 1, {
      action: "create",
      status: d.status,
      outcome: "success",
    });

    return NextResponse.json(
      { payment: mapPaymentRow(fullRows[0] as Record<string, unknown>) },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create payment error:", err);
    metric("crm.payments.recorded", 1, { action: "create", outcome: "error" });
    return NextResponse.json(
      { error: "No se pudo registrar el pago." },
      { status: 500 }
    );
  }
}
