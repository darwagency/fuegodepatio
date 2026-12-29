import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { mapClientRow } from "@/lib/crm/mappers";

const createClientSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio").max(160),
  company: z.string().trim().max(160).optional().default(""),
  rut: z.string().trim().max(40).optional().default(""),
  phone: z.string().trim().max(60).optional().default(""),
  email: z.string().trim().max(160).optional().default(""),
  comuna: z.string().trim().max(120).optional().default(""),
  clientType: z
    .enum(["novios", "empresa", "particular", "productora"])
    .optional()
    .default("particular"),
  source: z
    .enum(["web", "whatsapp", "instagram", "matrimonios_cl", "referido", "otro"])
    .optional()
    .default("web"),
  notes: z.string().trim().max(4000).optional().default(""),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const sp = request.nextUrl.searchParams;
    const search = (sp.get("search") || "").trim();
    const clientType = (sp.get("clientType") || "").trim();
    const source = (sp.get("source") || "").trim();

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(c.name ILIKE $${idx} OR c.company ILIKE $${idx} OR c.phone ILIKE $${idx} OR c.email ILIKE $${idx} OR c.comuna ILIKE $${idx})`
      );
    }
    if (clientType && clientType !== "todos") {
      params.push(clientType);
      conditions.push(`c.client_type = $${params.length}`);
    }
    if (source && source !== "todos") {
      params.push(source);
      conditions.push(`c.source = $${params.length}`);
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const sql = getSql();
    const rows = await sql.query(
      `
        SELECT
          c.*,
          COALESCE(ds.deals_count, 0)::int AS deals_count,
          COALESCE(qs.quotes_count, 0)::int AS quotes_count,
          COALESCE(ds.total_value_clp, 0)::bigint AS total_value_clp,
          COALESCE(ps.collected_clp, 0)::bigint AS collected_clp
        FROM clients c
        LEFT JOIN LATERAL (
          SELECT
            count(*)::int AS deals_count,
            COALESCE(SUM(CASE WHEN d.stage <> 'perdido' THEN d.estimated_value_clp ELSE 0 END), 0)::bigint AS total_value_clp
          FROM deals d
          WHERE d.client_id = c.id
        ) ds ON true
        LEFT JOIN LATERAL (
          SELECT count(*)::int AS quotes_count
          FROM quotes q
          WHERE q.client_id = c.id
        ) qs ON true
        LEFT JOIN LATERAL (
          SELECT COALESCE(SUM(CASE WHEN p.status = 'pagado' THEN p.amount_clp ELSE 0 END), 0)::bigint AS collected_clp
          FROM payments p
          INNER JOIN deals d ON d.id = p.deal_id
          WHERE d.client_id = c.id
        ) ps ON true
        ${whereSql}
        ORDER BY c.created_at DESC
      `,
      params
    );

    return NextResponse.json({
      clients: rows.map((r) => mapClientRow(r as Record<string, unknown>)),
    });
  } catch (err) {
    console.error("List clients error:", err);
    return NextResponse.json(
      { error: "No se pudieron cargar los clientes." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createClientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const sql = getSql();
    const d = parsed.data;
    const rows = await sql`
      INSERT INTO clients (name, company, rut, phone, email, comuna, client_type, source, notes)
      VALUES (${d.name}, ${d.company}, ${d.rut}, ${d.phone}, ${d.email}, ${d.comuna}, ${d.clientType}, ${d.source}, ${d.notes})
      RETURNING *, 0::int AS deals_count, 0::int AS quotes_count, 0::bigint AS total_value_clp, 0::bigint AS collected_clp
    `;

    return NextResponse.json(
      { client: mapClientRow(rows[0] as Record<string, unknown>) },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create client error:", err);
    return NextResponse.json(
      { error: "No se pudo crear el cliente." },
      { status: 500 }
    );
  }
}
