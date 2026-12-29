import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { DEAL_STAGE_MAP, isValidId, type DealStage } from "@/lib/crm/constants";
import {
  mapActivityRow,
  mapClientRow,
  mapDealRow,
  mapPaymentRow,
  mapQuoteRow,
} from "@/lib/crm/mappers";

const updateDealSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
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
    .optional(),
  priority: z.enum(["baja", "media", "alta"]).optional(),
  eventType: z.string().trim().optional(),
  eventTypeCustom: z.string().trim().max(120).optional(),
  eventDate: z.string().nullable().optional(),
  timeRange: z.string().trim().max(120).optional(),
  comuna: z.string().trim().max(120).optional(),
  venueName: z.string().trim().max(160).optional(),
  workSpace: z.string().trim().max(160).optional(),
  pax: z.number().int().min(1).max(5000).optional(),
  channel: z.string().trim().max(60).optional(),
  interestedGastronomy: z.array(z.string().trim()).optional(),
  interestedExtras: z.array(z.string().trim()).optional(),
  estimatedValueClp: z.number().int().min(0).optional(),
  nextFollowUpAt: z.string().nullable().optional(),
  lostReason: z.string().trim().max(400).optional(),
  notes: z.string().trim().max(4000).optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const dealId = isValidId(rawId);
  if (!dealId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const [dealRows, quoteRows, paymentRows, activityRows] = await Promise.all([
      sql`
        SELECT
          d.*,
          c.name AS client_name,
          c.company AS client_company,
          c.phone AS client_phone,
          c.email AS client_email,
          (SELECT count(*)::int FROM quotes q WHERE q.deal_id = d.id) AS quotes_count,
          lq.id AS latest_quote_id,
          lq.quote_number AS latest_quote_number,
          lq.status AS latest_quote_status,
          COALESCE(lq.total_clp, 0)::bigint AS latest_quote_total_clp,
          COALESCE(lq.meat_total_kg, 0)::numeric AS meat_total_kg,
          COALESCE(lq.total_bocados, 0)::int AS total_bocados,
          COALESCE(lq.total_staff, 0)::int AS total_staff,
          (SELECT COALESCE(SUM(CASE WHEN p.status = 'pagado' THEN p.amount_clp ELSE 0 END), 0)::bigint FROM payments p WHERE p.deal_id = d.id) AS paid_clp,
          (SELECT COALESCE(SUM(CASE WHEN p.status <> 'anulado' THEN p.amount_clp ELSE 0 END), 0)::bigint FROM payments p WHERE p.deal_id = d.id) AS scheduled_payments_clp
        FROM deals d
        INNER JOIN clients c ON c.id = d.client_id
        LEFT JOIN LATERAL (
          SELECT id, quote_number, status, total_clp, meat_total_kg, total_bocados, total_staff
          FROM quotes q
          WHERE q.deal_id = d.id
          ORDER BY (q.status = 'aprobada') DESC, q.updated_at DESC, q.id DESC
          LIMIT 1
        ) lq ON true
        WHERE d.id = ${dealId}
        LIMIT 1
      `,
      sql`
        SELECT q.*, d.title AS deal_title, d.stage AS deal_stage
        FROM quotes q
        LEFT JOIN deals d ON d.id = q.deal_id
        WHERE q.deal_id = ${dealId}
        ORDER BY q.updated_at DESC, q.id DESC
      `,
      sql`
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
        WHERE p.deal_id = ${dealId}
        ORDER BY p.due_date ASC NULLS LAST, p.id ASC
      `,
      sql`
        SELECT a.*, u.full_name AS created_by_name
        FROM activities a
        LEFT JOIN crm_users u ON u.id = a.created_by_user_id
        WHERE a.deal_id = ${dealId}
        ORDER BY a.created_at DESC, a.id DESC
      `,
    ]);

    if (dealRows.length === 0) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }

    const dealRow = dealRows[0] as Record<string, unknown>;
    const clientRows = await sql`
      SELECT
        c.*,
        (SELECT count(*)::int FROM deals d WHERE d.client_id = c.id) AS deals_count,
        (SELECT count(*)::int FROM quotes q WHERE q.client_id = c.id) AS quotes_count,
        (SELECT COALESCE(SUM(CASE WHEN d.stage <> 'perdido' THEN d.estimated_value_clp ELSE 0 END), 0)::bigint FROM deals d WHERE d.client_id = c.id) AS total_value_clp,
        (SELECT COALESCE(SUM(CASE WHEN p.status = 'pagado' THEN p.amount_clp ELSE 0 END), 0)::bigint FROM payments p INNER JOIN deals d ON d.id = p.deal_id WHERE d.client_id = c.id) AS collected_clp
      FROM clients c
      WHERE c.id = ${Number(dealRow.client_id)}
      LIMIT 1
    `;

    return NextResponse.json({
      deal: mapDealRow(dealRow),
      client: clientRows[0]
        ? mapClientRow(clientRows[0] as Record<string, unknown>)
        : null,
      quotes: quoteRows.map((r) => mapQuoteRow(r as Record<string, unknown>)),
      payments: paymentRows.map((r) => mapPaymentRow(r as Record<string, unknown>)),
      activities: activityRows.map((r) => mapActivityRow(r as Record<string, unknown>)),
    });
  } catch (err) {
    console.error("Get deal detail error:", err);
    return NextResponse.json(
      { error: "No se pudo cargar el detalle del evento." },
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
  const dealId = isValidId(rawId);
  if (!dealId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const startedAt = performance.now();
  try {
    const body = await request.json();
    const parsed = updateDealSchema.safeParse(body);
    if (!parsed.success) {
      metric("crm.deals.mutated", 1, { action: "update", outcome: "invalid" });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const sql = getSql();
    const existingRows = await sql`
      SELECT id, client_id, stage FROM deals WHERE id = ${dealId} LIMIT 1
    `;
    if (existingRows.length === 0) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }
    const existing = existingRows[0];
    const prevStage = String(existing.stage) as DealStage;
    const d = parsed.data;

    const fields: string[] = [];
    const values: unknown[] = [];

    const mapCols: Array<[keyof typeof d, string, unknown?]> = [
      ["title", "title"],
      ["stage", "stage"],
      ["priority", "priority"],
      ["eventType", "event_type"],
      ["eventTypeCustom", "event_type_custom"],
      ["timeRange", "time_range"],
      ["comuna", "comuna"],
      ["venueName", "venue_name"],
      ["workSpace", "work_space"],
      ["pax", "pax"],
      ["channel", "channel"],
      ["interestedGastronomy", "interested_gastronomy"],
      ["interestedExtras", "interested_extras"],
      ["estimatedValueClp", "estimated_value_clp"],
      ["lostReason", "lost_reason"],
      ["notes", "notes"],
    ];

    for (const [key, col] of mapCols) {
      if (d[key] !== undefined) {
        values.push(d[key]);
        fields.push(`${col} = $${values.length}`);
      }
    }

    if (d.eventDate !== undefined) {
      const safeDate =
        d.eventDate && /^\d{4}-\d{2}-\d{2}$/.test(d.eventDate)
          ? d.eventDate
          : null;
      values.push(safeDate);
      fields.push(`event_date = $${values.length}`);
    }

    if (d.nextFollowUpAt !== undefined) {
      const safeFollow = d.nextFollowUpAt
        ? new Date(d.nextFollowUpAt).toISOString()
        : null;
      values.push(safeFollow);
      fields.push(`next_follow_up_at = $${values.length}`);
    }

    if (fields.length === 0) {
      return NextResponse.json({ error: "Sin cambios" }, { status: 400 });
    }

    values.push(dealId);
    await sql.query(
      `UPDATE deals SET ${fields.join(", ")} WHERE id = $${values.length}`,
      values
    );

    if (d.stage && d.stage !== prevStage) {
      const prevLabel = DEAL_STAGE_MAP.get(prevStage)?.label ?? prevStage;
      const nextLabel = DEAL_STAGE_MAP.get(d.stage)?.label ?? d.stage;
      await sql`
        INSERT INTO activities (deal_id, client_id, type, title, body, created_by_user_id)
        VALUES (
          ${dealId},
          ${Number(existing.client_id)},
          'sistema',
          ${`Etapa actualizada: ${prevLabel} → ${nextLabel}`},
          ${d.stage === "perdido" && d.lostReason ? `Motivo: ${d.lostReason}` : ""},
          ${auth.session.id}
        )
      `;
    }

    const refreshed = await sql`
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
      WHERE d.id = ${dealId}
      LIMIT 1
    `;

    metric("crm.deals.mutated", 1, { action: "update", outcome: "success" });
    return NextResponse.json({
      deal: mapDealRow(refreshed[0] as Record<string, unknown>),
    });
  } catch (err) {
    console.error("Update deal error:", err);
    metric("crm.deals.mutated", 1, { action: "update", outcome: "error" });
    return NextResponse.json(
      { error: "No se pudo actualizar el evento." },
      { status: 500 }
    );
  } finally {
    metric("crm.deals.duration_ms", performance.now() - startedAt, {
      action: "update",
    });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const dealId = isValidId(rawId);
  if (!dealId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const deleted = await sql`DELETE FROM deals WHERE id = ${dealId} RETURNING id`;
    if (deleted.length === 0) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }
    metric("crm.deals.mutated", 1, { action: "delete", outcome: "success" });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete deal error:", err);
    metric("crm.deals.mutated", 1, { action: "delete", outcome: "error" });
    return NextResponse.json(
      { error: "No se pudo eliminar el evento." },
      { status: 500 }
    );
  }
}
