import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { DEAL_STAGES } from "@/lib/crm/constants";
import { mapActivityRow, mapDealRow } from "@/lib/crm/mappers";

const DEAL_SELECT_ENRICHED = `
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

export async function GET() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const sql = getSql();

    const [
      stageRows,
      paymentTotalsRows,
      countsRows,
      upcomingRows,
      recentLeadsRows,
      openTasksRows,
    ] = await Promise.all([
      sql`
        SELECT
          stage,
          count(*)::int AS count,
          COALESCE(SUM(estimated_value_clp), 0)::bigint AS total_value_clp,
          COALESCE(SUM(pax), 0)::int AS pax_total
        FROM deals
        GROUP BY stage
      `,
      sql`
        SELECT
          COALESCE(SUM(CASE WHEN status = 'pagado' THEN amount_clp ELSE 0 END), 0)::bigint AS collected_clp,
          COALESCE(SUM(CASE WHEN status = 'pendiente' THEN amount_clp ELSE 0 END), 0)::bigint AS pending_clp,
          COALESCE(SUM(CASE WHEN status = 'vencido' OR (status = 'pendiente' AND due_date < CURRENT_DATE) THEN amount_clp ELSE 0 END), 0)::bigint AS overdue_clp
        FROM payments
      `,
      sql`
        SELECT
          (SELECT count(*)::int FROM clients) AS total_clients,
          (SELECT count(*)::int FROM quotes) AS total_quotes
      `,
      sql.query(`
        ${DEAL_SELECT_ENRICHED}
        WHERE d.stage NOT IN ('perdido', 'completado')
        ORDER BY d.event_date ASC NULLS LAST, d.created_at DESC
        LIMIT 8
      `),
      sql.query(`
        ${DEAL_SELECT_ENRICHED}
        WHERE d.stage IN ('nuevo_lead', 'contactado')
        ORDER BY d.created_at DESC
        LIMIT 6
      `),
      sql`
        SELECT
          a.*,
          d.title AS deal_title,
          c.name AS client_name,
          u.full_name AS created_by_name
        FROM activities a
        INNER JOIN deals d ON d.id = a.deal_id
        INNER JOIN clients c ON c.id = a.client_id
        LEFT JOIN crm_users u ON u.id = a.created_by_user_id
        WHERE a.completed_at IS NULL
          AND (a.due_at IS NOT NULL OR a.type = 'tarea')
        ORDER BY a.due_at ASC NULLS LAST, a.created_at DESC
        LIMIT 8
      `,
    ]);

    const stageMap = new Map<
      string,
      { count: number; totalValueClp: number; paxTotal: number }
    >();
    for (const r of stageRows) {
      stageMap.set(String(r.stage), {
        count: Number(r.count || 0),
        totalValueClp: Number(r.total_value_clp || 0),
        paxTotal: Number(r.pax_total || 0),
      });
    }

    const stageCounts = DEAL_STAGES.map((s) => ({
      stage: s.id,
      count: stageMap.get(s.id)?.count ?? 0,
      totalValueClp: stageMap.get(s.id)?.totalValueClp ?? 0,
    }));

    const activeIds = new Set([
      "nuevo_lead",
      "contactado",
      "cotizado",
      "negociacion",
      "reservado",
      "en_produccion",
    ]);
    const confirmedIds = new Set(["reservado", "en_produccion", "completado"]);

    let activePipelineClp = 0;
    let activeDealsCount = 0;
    let confirmedDealsCount = 0;
    let confirmedPaxTotal = 0;
    let confirmedValueTotal = 0;
    let totalDealsCount = 0;
    let openLeadsCount = 0;

    for (const [stage, agg] of stageMap.entries()) {
      totalDealsCount += agg.count;
      if (activeIds.has(stage)) {
        activeDealsCount += agg.count;
        activePipelineClp += agg.totalValueClp;
      }
      if (confirmedIds.has(stage)) {
        confirmedDealsCount += agg.count;
        confirmedPaxTotal += agg.paxTotal;
        confirmedValueTotal += agg.totalValueClp;
      }
      if (stage === "nuevo_lead") {
        openLeadsCount += agg.count;
      }
    }

    const pay = paymentTotalsRows[0] || {};
    const counts = countsRows[0] || {};

    return NextResponse.json({
      kpis: {
        activePipelineClp,
        activeDealsCount,
        confirmedDealsCount,
        confirmedPaxTotal,
        conversionRate:
          totalDealsCount > 0
            ? Math.round((confirmedDealsCount / totalDealsCount) * 100)
            : 0,
        averageTicketClp:
          confirmedDealsCount > 0
            ? Math.round(confirmedValueTotal / confirmedDealsCount)
            : 0,
        collectedClp: Number(pay.collected_clp || 0),
        pendingClp: Number(pay.pending_clp || 0),
        overdueClp: Number(pay.overdue_clp || 0),
        totalClients: Number(counts.total_clients || 0),
        totalQuotes: Number(counts.total_quotes || 0),
        openLeadsCount,
      },
      stageCounts,
      upcomingEvents: upcomingRows.map((r) => mapDealRow(r as Record<string, unknown>)),
      recentLeads: recentLeadsRows.map((r) => mapDealRow(r as Record<string, unknown>)),
      openTasks: openTasksRows.map((r) => mapActivityRow(r as Record<string, unknown>)),
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    return NextResponse.json(
      { error: "No se pudo cargar el resumen del CRM." },
      { status: 500 }
    );
  }
}
