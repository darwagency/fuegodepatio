import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";

export async function GET() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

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
          (SELECT count(*)::int FROM crm_users) AS users
      `,
    ]);

    const latencyMs = Math.round(performance.now() - startedAt);
    const info = infoRows[0];
    const counts = countRows[0];

    return NextResponse.json({
      ok: true,
      provider: "Neon Postgres",
      database: info.database_name,
      pgVersion: String(info.pg_version || "").split(",")[0],
      serverTime: info.server_time,
      latencyMs,
      counts: {
        clients: Number(counts.clients || 0),
        deals: Number(counts.deals || 0),
        quotes: Number(counts.quotes || 0),
        payments: Number(counts.payments || 0),
        activities: Number(counts.activities || 0),
        users: Number(counts.users || 0),
      },
    });
  } catch (err) {
    console.error("CRM health error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "No se pudo conectar a Neon Postgres",
        latencyMs: Math.round(performance.now() - startedAt),
      },
      { status: 500 }
    );
  }
}
