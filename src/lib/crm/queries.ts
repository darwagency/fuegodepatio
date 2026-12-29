import { asc } from "drizzle-orm";
import { getDb, getSql } from "@/lib/db";
import { crmUsers } from "@/lib/db/schema";
import {
  DEAL_STAGES,
  DEFAULT_ENABLED_MODULES,
  normalizeEnabledModules,
  type EnabledModules,
  type UserRole,
} from "./constants";
import {
  mapActivityRow,
  mapClientRow,
  mapDealRow,
  mapPaymentRow,
  mapQuoteRow,
} from "./mappers";
import type {
  CrmActivityRow,
  CrmClientRow,
  CrmDealRow,
  CrmPaymentRow,
  CrmQuoteRow,
  CrmUser,
  DashboardData,
  HealthSnapshot,
} from "@/components/crm/types";

export const DEAL_SELECT_ENRICHED = `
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

export async function getEnabledModules(): Promise<EnabledModules> {
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT value FROM crm_settings WHERE key = 'enabled_modules' LIMIT 1
    `;
    if (rows.length === 0) return { ...DEFAULT_ENABLED_MODULES };
    return normalizeEnabledModules(rows[0].value);
  } catch {
    return { ...DEFAULT_ENABLED_MODULES };
  }
}

export async function getShellMeta(): Promise<{
  enabledModules: EnabledModules;
  newLeadsCount: number;
  hasDemoData: boolean;
}> {
  const sql = getSql();
  const [modules, statsRows] = await Promise.all([
    getEnabledModules(),
    sql`
      SELECT
        (SELECT count(*)::int FROM deals WHERE stage = 'nuevo_lead') AS new_leads_count,
        (
          EXISTS (SELECT 1 FROM clients WHERE is_demo = true)
          OR EXISTS (SELECT 1 FROM deals WHERE is_demo = true)
          OR EXISTS (SELECT 1 FROM quotes WHERE is_demo = true)
        ) AS has_demo_data
    `,
  ]);
  const stats = statsRows[0] || {};
  return {
    enabledModules: modules,
    newLeadsCount: Number(stats.new_leads_count || 0),
    hasDemoData: Boolean(stats.has_demo_data),
  };
}

export async function getDashboardData(): Promise<DashboardData> {
  const sql = getSql();

  const [
    stageRows,
    paymentTotalsRows,
    countsRows,
    upcomingRows,
    recentLeadsRows,
    openTasksRows,
    demoRows,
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
        COALESCE(SUM(CASE WHEN status = 'pendiente' AND (due_date IS NULL OR due_date >= CURRENT_DATE) THEN amount_clp ELSE 0 END), 0)::bigint AS pending_clp,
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
    sql`
      SELECT
        (SELECT id FROM deals WHERE is_demo = true ORDER BY id ASC LIMIT 1) AS demo_deal_id,
        (
          EXISTS (SELECT 1 FROM clients WHERE is_demo = true)
          OR EXISTS (SELECT 1 FROM deals WHERE is_demo = true)
          OR EXISTS (SELECT 1 FROM quotes WHERE is_demo = true)
          OR EXISTS (SELECT 1 FROM payments WHERE is_demo = true)
          OR EXISTS (SELECT 1 FROM activities WHERE is_demo = true)
        ) AS has_demo_data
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
  const demo = demoRows[0] || {};

  return {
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
    upcomingEvents: upcomingRows.map((r) =>
      mapDealRow(r as Record<string, unknown>)
    ),
    recentLeads: recentLeadsRows.map((r) =>
      mapDealRow(r as Record<string, unknown>)
    ),
    openTasks: openTasksRows.map((r) =>
      mapActivityRow(r as Record<string, unknown>)
    ),
    hasDemoData: Boolean(demo.has_demo_data),
    demoDealId: demo.demo_deal_id ? Number(demo.demo_deal_id) : null,
  };
}

export async function getDealsList(filters?: {
  stage?: string;
  search?: string;
  eventType?: string;
  month?: string;
}): Promise<CrmDealRow[]> {
  const stage = (filters?.stage || "").trim();
  const search = (filters?.search || "").trim();
  const eventType = (filters?.eventType || "").trim();
  const month = (filters?.month || "").trim();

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
      ${DEAL_SELECT_ENRICHED}
      ${whereSql}
      ORDER BY d.event_date ASC NULLS LAST, d.updated_at DESC
    `,
    params
  );

  return rows.map((r) => mapDealRow(r as Record<string, unknown>));
}

export async function getDealDetail(dealId: number): Promise<{
  deal: CrmDealRow;
  client: CrmClientRow | null;
  quotes: CrmQuoteRow[];
  payments: CrmPaymentRow[];
  activities: CrmActivityRow[];
} | null> {
  const sql = getSql();
  const [dealRows, quoteRows, paymentRows, activityRows] = await Promise.all([
    sql.query(`${DEAL_SELECT_ENRICHED} WHERE d.id = $1 LIMIT 1`, [dealId]),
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

  if (dealRows.length === 0) return null;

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

  return {
    deal: mapDealRow(dealRow),
    client: clientRows[0]
      ? mapClientRow(clientRows[0] as Record<string, unknown>)
      : null,
    quotes: quoteRows.map((r) => mapQuoteRow(r as Record<string, unknown>)),
    payments: paymentRows.map((r) =>
      mapPaymentRow(r as Record<string, unknown>)
    ),
    activities: activityRows.map((r) =>
      mapActivityRow(r as Record<string, unknown>)
    ),
  };
}

export async function getClientsList(filters?: {
  search?: string;
  clientType?: string;
  source?: string;
}): Promise<CrmClientRow[]> {
  const search = (filters?.search || "").trim();
  const clientType = (filters?.clientType || "").trim();
  const source = (filters?.source || "").trim();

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

  return rows.map((r) => mapClientRow(r as Record<string, unknown>));
}

export async function getClientDetail(clientId: number): Promise<{
  client: CrmClientRow;
  deals: CrmDealRow[];
  quotes: CrmQuoteRow[];
  activities: CrmActivityRow[];
} | null> {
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
    sql.query(
      `${DEAL_SELECT_ENRICHED} WHERE d.client_id = $1 ORDER BY d.event_date ASC NULLS LAST, d.created_at DESC`,
      [clientId]
    ),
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

  if (clientRows.length === 0) return null;

  return {
    client: mapClientRow(clientRows[0] as Record<string, unknown>),
    deals: dealRows.map((r) => mapDealRow(r as Record<string, unknown>)),
    quotes: quoteRows.map((r) => mapQuoteRow(r as Record<string, unknown>)),
    activities: activityRows.map((r) =>
      mapActivityRow(r as Record<string, unknown>)
    ),
  };
}

export async function getQuotesList(filters?: {
  status?: string;
  dealId?: number;
  search?: string;
  includeDoc?: boolean;
}): Promise<CrmQuoteRow[]> {
  const status = (filters?.status || "").trim();
  const search = (filters?.search || "").trim();
  const includeDoc = Boolean(filters?.includeDoc);

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (status && status !== "todos") {
    params.push(status);
    conditions.push(`q.status = $${params.length}`);
  }
  if (filters?.dealId && Number.isInteger(filters.dealId)) {
    params.push(filters.dealId);
    conditions.push(`q.deal_id = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(
      `(q.quote_number ILIKE $${idx} OR q.client_name ILIKE $${idx} OR q.event_title ILIKE $${idx} OR q.location ILIKE $${idx})`
    );
  }

  const whereSql =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const sql = getSql();
  const rows = await sql.query(
    `
      SELECT
        q.id, q.quote_number, q.version, q.client_id, q.deal_id, q.status, q.format,
        q.event_title, q.client_name, q.event_date, q.pax, q.location,
        q.neto_clp, q.iva_clp, q.total_clp, q.price_per_pax_clp, q.include_iva,
        q.meat_total_kg, q.total_bocados, q.total_staff, q.is_demo,
        q.sent_at, q.approved_at, q.created_at, q.updated_at,
        ${includeDoc ? "q.document_json," : ""}
        d.title AS deal_title,
        d.stage AS deal_stage
      FROM quotes q
      LEFT JOIN deals d ON d.id = q.deal_id
      ${whereSql}
      ORDER BY q.updated_at DESC, q.id DESC
    `,
    params
  );

  return rows.map((r) => mapQuoteRow(r as Record<string, unknown>, includeDoc));
}

export async function getQuoteById(quoteId: number): Promise<CrmQuoteRow | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT q.*, d.title AS deal_title, d.stage AS deal_stage
    FROM quotes q
    LEFT JOIN deals d ON d.id = q.deal_id
    WHERE q.id = ${quoteId}
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  return mapQuoteRow(rows[0] as Record<string, unknown>, true);
}

export async function getPaymentsList(filters?: {
  status?: string;
  dealId?: number;
}): Promise<{
  payments: CrmPaymentRow[];
  summary: { collectedClp: number; pendingClp: number; overdueClp: number };
}> {
  const status = (filters?.status || "").trim();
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
  if (filters?.dealId && Number.isInteger(filters.dealId)) {
    params.push(filters.dealId);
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
  return {
    payments: rows.map((r) => mapPaymentRow(r as Record<string, unknown>)),
    summary: {
      collectedClp: Number(t.collected_clp || 0),
      pendingClp: Number(t.pending_clp || 0),
      overdueClp: Number(t.overdue_clp || 0),
    },
  };
}

export async function getUsersList(): Promise<CrmUser[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: crmUsers.id,
      username: crmUsers.username,
      email: crmUsers.email,
      fullName: crmUsers.fullName,
      role: crmUsers.role,
      isActive: crmUsers.isActive,
      lastLoginAt: crmUsers.lastLoginAt,
      createdAt: crmUsers.createdAt,
    })
    .from(crmUsers)
    .orderBy(asc(crmUsers.id));

  return rows.map((u) => ({
    ...u,
    id: Number(u.id),
    role: u.role as UserRole,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  }));
}

export async function getHealthSnapshot(): Promise<HealthSnapshot> {
  const startedAt = performance.now();
  try {
    const sql = getSql();
    const [infoRows, countRows] = await Promise.all([
      sql`SELECT version() AS pg_version, now()::text AS server_time, current_database() AS database_name`,
      sql`
        SELECT
          (SELECT count(*)::int FROM clients) AS clients,
          (SELECT count(*)::int FROM deals) AS deals,
          (SELECT count(*)::int FROM quotes) AS quotes,
          (SELECT count(*)::int FROM payments) AS payments,
          (SELECT count(*)::int FROM activities) AS activities,
          (SELECT count(*)::int FROM crm_users) AS users,
          (
            (SELECT count(*)::int FROM clients WHERE is_demo = true) +
            (SELECT count(*)::int FROM deals WHERE is_demo = true) +
            (SELECT count(*)::int FROM quotes WHERE is_demo = true) +
            (SELECT count(*)::int FROM payments WHERE is_demo = true) +
            (SELECT count(*)::int FROM activities WHERE is_demo = true)
          ) AS demo_records
      `,
    ]);

    const latencyMs = Math.round(performance.now() - startedAt);
    const info = infoRows[0];
    const counts = countRows[0];

    return {
      ok: true,
      provider: "Neon Postgres",
      database: String(info.database_name ?? ""),
      pgVersion: String(info.pg_version || "").split(",")[0],
      serverTime: String(info.server_time ?? ""),
      latencyMs,
      counts: {
        clients: Number(counts.clients || 0),
        deals: Number(counts.deals || 0),
        quotes: Number(counts.quotes || 0),
        payments: Number(counts.payments || 0),
        activities: Number(counts.activities || 0),
        users: Number(counts.users || 0),
        demoRecords: Number(counts.demo_records || 0),
      },
    };
  } catch (err) {
    console.error("CRM health error:", err);
    return {
      ok: false,
      error: "No se pudo conectar a Neon Postgres",
      latencyMs: Math.round(performance.now() - startedAt),
    };
  }
}
