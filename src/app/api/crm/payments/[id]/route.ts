import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { isValidId } from "@/lib/crm/constants";
import { mapPaymentRow } from "@/lib/crm/mappers";

const updatePaymentSchema = z.object({
  label: z.string().trim().min(1).max(200).optional(),
  percentage: z.number().min(0).max(100).nullable().optional(),
  amountClp: z.number().int().positive().optional(),
  dueDate: z.string().nullable().optional(),
  paidAt: z.string().nullable().optional(),
  status: z.enum(["pendiente", "pagado", "vencido", "anulado"]).optional(),
  paymentMethod: z
    .enum(["transferencia", "efectivo", "tarjeta", "cheque", "otro"])
    .optional(),
  reference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const paymentId = isValidId(rawId);
  if (!paymentId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = updatePaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const sql = getSql();
    const existingRows = await sql`
      SELECT p.*, d.client_id
      FROM payments p
      INNER JOIN deals d ON d.id = p.deal_id
      WHERE p.id = ${paymentId}
      LIMIT 1
    `;
    if (existingRows.length === 0) {
      return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });
    }
    const existing = existingRows[0];
    const d = parsed.data;

    const fields: string[] = [];
    const values: unknown[] = [];

    if (d.label !== undefined) {
      values.push(d.label);
      fields.push(`label = $${values.length}`);
    }
    if (d.percentage !== undefined) {
      values.push(d.percentage);
      fields.push(`percentage = $${values.length}`);
    }
    if (d.amountClp !== undefined) {
      values.push(d.amountClp);
      fields.push(`amount_clp = $${values.length}`);
    }
    if (d.dueDate !== undefined) {
      const safe =
        d.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(d.dueDate) ? d.dueDate : null;
      values.push(safe);
      fields.push(`due_date = $${values.length}`);
    }
    if (d.status !== undefined) {
      values.push(d.status);
      fields.push(`status = $${values.length}`);
    }
    if (d.paidAt !== undefined) {
      values.push(d.paidAt ? new Date(d.paidAt).toISOString() : null);
      fields.push(`paid_at = $${values.length}`);
    } else if (d.status === "pagado" && !existing.paid_at) {
      values.push(new Date().toISOString());
      fields.push(`paid_at = $${values.length}`);
    }
    if (d.paymentMethod !== undefined) {
      values.push(d.paymentMethod);
      fields.push(`payment_method = $${values.length}`);
    }
    if (d.reference !== undefined) {
      values.push(d.reference);
      fields.push(`reference = $${values.length}`);
    }
    if (d.notes !== undefined) {
      values.push(d.notes);
      fields.push(`notes = $${values.length}`);
    }

    if (fields.length === 0) {
      return NextResponse.json({ error: "Sin cambios" }, { status: 400 });
    }

    values.push(paymentId);
    await sql.query(
      `UPDATE payments SET ${fields.join(", ")} WHERE id = $${values.length}`,
      values
    );

    if (d.status === "pagado" && String(existing.status) !== "pagado") {
      const finalAmt = d.amountClp ?? Number(existing.amount_clp);
      const finalLabel = d.label ?? String(existing.label);
      const finalMethod = d.paymentMethod ?? String(existing.payment_method);
      const finalRef = d.reference ?? String(existing.reference || "");
      await sql`
        INSERT INTO activities (deal_id, client_id, quote_id, type, title, body, created_by_user_id)
        VALUES (
          ${Number(existing.deal_id)},
          ${Number(existing.client_id)},
          ${existing.quote_id ? Number(existing.quote_id) : null},
          'sistema',
          ${`Pago confirmado: ${finalLabel}`},
          ${`$${finalAmt.toLocaleString("es-CL")} · ${finalMethod}${finalRef ? ` · Ref: ${finalRef}` : ""}`},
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
      WHERE p.id = ${paymentId}
      LIMIT 1
    `;

    metric("crm.payments.recorded", 1, {
      action: "update",
      status: d.status ?? String(existing.status),
      outcome: "success",
    });

    return NextResponse.json({
      payment: mapPaymentRow(fullRows[0] as Record<string, unknown>),
    });
  } catch (err) {
    console.error("Update payment error:", err);
    metric("crm.payments.recorded", 1, { action: "update", outcome: "error" });
    return NextResponse.json(
      { error: "No se pudo actualizar el pago." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const paymentId = isValidId(rawId);
  if (!paymentId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const deleted = await sql`
      DELETE FROM payments WHERE id = ${paymentId} RETURNING id
    `;
    if (deleted.length === 0) {
      return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete payment error:", err);
    return NextResponse.json(
      { error: "No se pudo eliminar el pago." },
      { status: 500 }
    );
  }
}
