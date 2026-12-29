import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { isValidId } from "@/lib/crm/constants";
import {
  mapActivityRow,
  mapClientRow,
  mapDealRow,
  mapQuoteRow,
} from "@/lib/crm/mappers";

const updateClientSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  company: z.string().trim().max(160).optional(),
  rut: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(60).optional(),
  email: z.string().trim().max(160).optional(),
  comuna: z.string().trim().max(120).optional(),
  clientType: z.enum(["novios", "empresa", "particular", "productora"]).optional(),
  source: z
    .enum(["web", "whatsapp", "instagram", "matrimonios_cl", "referido", "otro"])
    .optional(),
  notes: z.string().trim().max(4000).optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const clientId = isValidId(rawId);
  if (!clientId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const [clientRows, dealRows, quoteRows, activityRows] = await Promise.all([
      sql`
        SELECT
          c.*,
          (SELECT count(*)::int FROM deals d WHERE d.client_id = c.id) AS deals_count,
          (SELECT count(*)::int FROM quotes q WHERE q.client_id = c.id) AS quotes_count,
          (SELECT COALESCE(SUM(CASE WHEN d.stage <> 'perdido' THEN d.estimated_value_clp ELSE 0 END), 0)::bigint FROM deals d WHERE d.client_id = c.id) AS total_value_clp,
          (SELECT COALESCE(SUM(CASE WHEN p.status = 'pagado' THEN p.amount_clp ELSE 0 END), 0)::bigint FROM payments p INNER JOIN deals d ON d.id = p.deal_id WHERE d.client_id = c.id) AS collected_clp
        FROM clients c
        WHERE c.id = ${clientId}
        LIMIT 1
      `,
      sql`
        SELECT
          d.*,
          c.name AS client_name,
          c.company AS client_company,
          c.phone AS client_phone,
          c.email AS client_email,
          (SELECT count(*)::int FROM quotes q WHERE q.deal_id = d.id) AS quotes_count,
          (SELECT COALESCE(SUM(CASE WHEN p.status = 'pagado' THEN p.amount_clp ELSE 0 END), 0)::bigint FROM payments p WHERE p.deal_id = d.id) AS paid_clp,
          (SELECT COALESCE(SUM(CASE WHEN p.status <> 'anulado' THEN p.amount_clp ELSE 0 END), 0)::bigint FROM payments p WHERE p.deal_id = d.id) AS scheduled_payments_clp
        FROM deals d
        INNER JOIN clients c ON c.id = d.client_id
        WHERE d.client_id = ${clientId}
        ORDER BY d.event_date ASC NULLS LAST, d.created_at DESC
      `,
      sql`
        SELECT q.*, d.title AS deal_title, d.stage AS deal_stage
        FROM quotes q
        LEFT JOIN deals d ON d.id = q.deal_id
        WHERE q.client_id = ${clientId}
        ORDER BY q.updated_at DESC
      `,
      sql`
        SELECT a.*, d.title AS deal_title, u.full_name AS created_by_name
        FROM activities a
        INNER JOIN deals d ON d.id = a.deal_id
        LEFT JOIN crm_users u ON u.id = a.created_by_user_id
        WHERE a.client_id = ${clientId}
        ORDER BY a.created_at DESC
        LIMIT 50
      `,
    ]);

    if (clientRows.length === 0) {
      return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
    }

    return NextResponse.json({
      client: mapClientRow(clientRows[0] as Record<string, unknown>),
      deals: dealRows.map((r) => mapDealRow(r as Record<string, unknown>)),
      quotes: quoteRows.map((r) => mapQuoteRow(r as Record<string, unknown>)),
      activities: activityRows.map((r) => mapActivityRow(r as Record<string, unknown>)),
    });
  } catch (err) {
    console.error("Get client detail error:", err);
    return NextResponse.json(
      { error: "No se pudo cargar el cliente." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const clientId = isValidId(rawId);
  if (!clientId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = updateClientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const fields: string[] = [];
    const values: unknown[] = [];

    const mapping: Array<[keyof typeof d, string]> = [
      ["name", "name"],
      ["company", "company"],
      ["rut", "rut"],
      ["phone", "phone"],
      ["email", "email"],
      ["comuna", "comuna"],
      ["clientType", "client_type"],
      ["source", "source"],
      ["notes", "notes"],
    ];

    for (const [key, col] of mapping) {
      if (d[key] !== undefined) {
        values.push(d[key]);
        fields.push(`${col} = $${values.length}`);
      }
    }

    if (fields.length === 0) {
      return NextResponse.json({ error: "Sin cambios" }, { status: 400 });
    }

    values.push(clientId);
    const sql = getSql();
    const updated = await sql.query(
      `UPDATE clients SET ${fields.join(", ")} WHERE id = $${values.length} RETURNING *`,
      values
    );

    if (updated.length === 0) {
      return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
    }

    return NextResponse.json({
      client: mapClientRow(updated[0] as Record<string, unknown>),
    });
  } catch (err) {
    console.error("Update client error:", err);
    return NextResponse.json(
      { error: "No se pudo actualizar el cliente." },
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
  const clientId = isValidId(rawId);
  if (!clientId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const deleted = await sql`
      DELETE FROM clients WHERE id = ${clientId} RETURNING id
    `;
    if (deleted.length === 0) {
      return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete client error:", err);
    return NextResponse.json(
      { error: "No se pudo eliminar el cliente." },
      { status: 500 }
    );
  }
}
