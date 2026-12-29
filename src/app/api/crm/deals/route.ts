import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { mapDealRow } from "@/lib/crm/mappers";

const newClientInlineSchema = z.object({
  name: z.string().trim().min(1, "Nombre del cliente requerido").max(160),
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
    .default("whatsapp"),
});

const createDealSchema = z.object({
  clientId: z.number().int().positive().optional(),
  newClient: newClientInlineSchema.optional(),
  title: z.string().trim().min(1, "Título requerido").max(200),
  stage: z
    .enum([
      "nuevo_lead",
      "contactado",
      "cotizado",
      "negociacion",
      "reservado",
      "en_produccion",
      "completado",
      "perdido",
    ])
    .optional()
    .default("nuevo_lead"),
  priority: z.enum(["baja", "media", "alta"]).optional().default("media"),
  eventType: z.string().trim().optional().default("otro"),
  eventTypeCustom: z.string().trim().max(120).optional().default(""),
  eventDate: z.string().nullable().optional(),
  timeRange: z.string().trim().max(120).optional().default(""),
  comuna: z.string().trim().max(120).optional().default(""),
  venueName: z.string().trim().max(160).optional().default(""),
  workSpace: z.string().trim().max(160).optional().default(""),
  pax: z.number().int().min(1).max(5000).optional().default(50),
  channel: z.string().trim().max(60).optional().default("directo"),
  interestedGastronomy: z.array(z.string().trim()).optional().default([]),
  interestedExtras: z.array(z.string().trim()).optional().default([]),
  estimatedValueClp: z.number().int().min(0).optional().default(0),
  nextFollowUpAt: z.string().nullable().optional(),
  lostReason: z.string().trim().max(400).optional().default(""),
  notes: z.string().trim().max(4000).optional().default(""),
});

const ENRICHED_SELECT = `
  SELECT
    d.*,
    c.name AS client_name,
    c.company AS client_company,
    c.phone AS client_phone,
    c.email AS client_email,
    COALESCE(qs.quotes_count, 0)::int AS quotes_count,
    lq.id AS latest_quote_id,
    lq.quote_number AS latest_quote_number,
    lq.status AS latest_quote_status,
    COALESCE(lq.total_clp, 0)::bigint AS latest_quote_total_clp,
    COALESCE(lq.meat_total_kg, 0)::numeric AS meat_total_kg,
    COALESCE(lq.total_bocados, 0)::int AS total_bocados,
    COALESCE(lq.total_staff, 0)::int AS total_staff,
    COALESCE(ps.paid_clp, 0)::bigint AS paid_clp,
    COALESCE(ps.scheduled_clp, 0)::bigint AS scheduled_payments_clp
  FROM deals d
  INNER JOIN clients c ON c.id = d.client_id
  LEFT JOIN LATERAL (
    SELECT count(*)::int AS quotes_count
    FROM quotes q
    WHERE q.deal_id = d.id
  ) qs ON true
  LEFT JOIN LATERAL (
    SELECT id, quote_number, status, total_clp, meat_total_kg, total_bocados, total_staff
    FROM quotes q
    WHERE q.deal_id = d.id
    ORDER BY (q.status = 'aprobada') DESC, q.updated_at DESC, q.id DESC
    LIMIT 1
  ) lq ON true
  LEFT JOIN LATERAL (
    SELECT
      COALESCE(SUM(CASE WHEN p.status = 'pagado' THEN p.amount_clp ELSE 0 END), 0)::bigint AS paid_clp,
      COALESCE(SUM(CASE WHEN p.status <> 'anulado' THEN p.amount_clp ELSE 0 END), 0)::bigint AS scheduled_clp
    FROM payments p
    WHERE p.deal_id = d.id
  ) ps ON true
`;

export async function GET(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const sp = request.nextUrl.searchParams;
    const stage = (sp.get("stage") || "").trim();
    const search = (sp.get("search") || "").trim();
    const eventType = (sp.get("eventType") || "").trim();
    const month = (sp.get("month") || "").trim(); // YYYY-MM

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (stage && stage !== "todos") {
      params.push(stage);
      conditions.push(`d.stage = $${params.length}`);
    }
    if (eventType && eventType !== "todos") {
      params.push(eventType);
      conditions.push(`d.event_type = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(d.title ILIKE $${idx} OR c.name ILIKE $${idx} OR c.company ILIKE $${idx} OR d.comuna ILIKE $${idx} OR d.venue_name ILIKE $${idx})`
      );
    }
    if (/^\d{4}-\d{2}$/.test(month)) {
      params.push(`${month}-01`);
      conditions.push(
        `d.event_date >= $${params.length}::date AND d.event_date < ($${params.length}::date + interval '1 month')`
      );
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const sql = getSql();
    const rows = await sql.query(
      `
        ${ENRICHED_SELECT}
        ${whereSql}
        ORDER BY d.event_date ASC NULLS LAST, d.updated_at DESC
      `,
      params
    );

    return NextResponse.json({
      deals: rows.map((r) => mapDealRow(r as Record<string, unknown>)),
    });
  } catch (err) {
    console.error("List deals error:", err);
    return NextResponse.json(
      { error: "No se pudieron cargar los eventos." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const startedAt = performance.now();
  try {
    const body = await request.json();
    const parsed = createDealSchema.safeParse(body);
    if (!parsed.success) {
      metric("crm.deals.mutated", 1, { action: "create", outcome: "invalid" });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const sql = getSql();
    let clientId = d.clientId ?? null;

    if (!clientId && d.newClient) {
      const nc = d.newClient;
      const inserted = await sql`
        INSERT INTO clients (name, phone, email, comuna, client_type, source, notes)
        VALUES (${nc.name}, ${nc.phone}, ${nc.email}, ${nc.comuna || d.comuna}, ${nc.clientType}, ${nc.source}, '')
        RETURNING id
      `;
      clientId = Number(inserted[0].id);
    }

    if (!clientId) {
      metric("crm.deals.mutated", 1, { action: "create", outcome: "invalid" });
      return NextResponse.json(
        { error: "Debes seleccionar un cliente o ingresar uno nuevo." },
        { status: 400 }
      );
    }

    const eventDate =
      d.eventDate && /^\d{4}-\d{2}-\d{2}$/.test(d.eventDate)
        ? d.eventDate
        : null;
    const nextFollowUp = d.nextFollowUpAt ? new Date(d.nextFollowUpAt).toISOString() : null;

    const insertedDeals = await sql`
      INSERT INTO deals (
        client_id, title, stage, priority, event_type, event_type_custom,
        event_date, time_range, comuna, venue_name, work_space, pax,
        channel, interested_gastronomy, interested_extras, estimated_value_clp,
        next_follow_up_at, lost_reason, notes, created_by_user_id
      )
      VALUES (
        ${clientId}, ${d.title}, ${d.stage}, ${d.priority}, ${d.eventType}, ${d.eventTypeCustom},
        ${eventDate}, ${d.timeRange}, ${d.comuna}, ${d.venueName}, ${d.workSpace}, ${d.pax},
        ${d.channel}, ${d.interestedGastronomy}, ${d.interestedExtras}, ${d.estimatedValueClp},
        ${nextFollowUp}, ${d.lostReason}, ${d.notes}, ${auth.session.id}
      )
      RETURNING id
    `;

    const dealId = Number(insertedDeals[0].id);

    await sql`
      INSERT INTO activities (deal_id, client_id, type, title, body, created_by_user_id)
      VALUES (${dealId}, ${clientId}, 'sistema', 'Evento creado en CRM', ${`Etapa inicial: ${d.stage} · ${d.pax} PAX`}, ${auth.session.id})
    `;

    const enriched = await sql.query(`${ENRICHED_SELECT} WHERE d.id = $1 LIMIT 1`, [dealId]);
    metric("crm.deals.mutated", 1, { action: "create", outcome: "success" });

    return NextResponse.json(
      { deal: mapDealRow(enriched[0] as Record<string, unknown>) },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create deal error:", err);
    metric("crm.deals.mutated", 1, { action: "create", outcome: "error" });
    return NextResponse.json(
      { error: "No se pudo crear el evento." },
      { status: 500 }
    );
  } finally {
    metric("crm.deals.duration_ms", performance.now() - startedAt, {
      action: "create",
    });
  }
}
