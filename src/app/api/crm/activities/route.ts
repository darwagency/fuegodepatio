import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { mapActivityRow } from "@/lib/crm/mappers";

const createActivitySchema = z.object({
  dealId: z.number().int().positive(),
  quoteId: z.number().int().positive().nullable().optional(),
  type: z
    .enum([
      "nota",
      "llamada",
      "whatsapp",
      "correo",
      "reunion",
      "degustacion",
      "tarea",
      "sistema",
    ])
    .default("nota"),
  title: z.string().trim().min(1, "Ingresa un título").max(220),
  body: z.string().trim().max(4000).optional().default(""),
  dueAt: z.string().nullable().optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const dealIdParam = request.nextUrl.searchParams.get("dealId");
    const openOnly = request.nextUrl.searchParams.get("openOnly") === "true";

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (dealIdParam && Number.isInteger(Number(dealIdParam))) {
      params.push(Number(dealIdParam));
      conditions.push(`a.deal_id = $${params.length}`);
    }
    if (openOnly) {
      conditions.push(`a.completed_at IS NULL AND (a.due_at IS NOT NULL OR a.type = 'tarea')`);
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const sql = getSql();
    const rows = await sql.query(
      `
        SELECT
          a.*,
          d.title AS deal_title,
          c.name AS client_name,
          u.full_name AS created_by_name
        FROM activities a
        INNER JOIN deals d ON d.id = a.deal_id
        INNER JOIN clients c ON c.id = a.client_id
        LEFT JOIN crm_users u ON u.id = a.created_by_user_id
        ${whereSql}
        ORDER BY a.created_at DESC, a.id DESC
        LIMIT 80
      `,
      params
    );

    return NextResponse.json({
      activities: rows.map((r) => mapActivityRow(r as Record<string, unknown>)),
    });
  } catch (err) {
    console.error("List activities error:", err);
    return NextResponse.json(
      { error: "No se pudieron cargar las actividades." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const sql = getSql();
    const dealRows = await sql`
      SELECT id, client_id FROM deals WHERE id = ${d.dealId} LIMIT 1
    `;
    if (dealRows.length === 0) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }

    const dueAt = d.dueAt ? new Date(d.dueAt).toISOString() : null;
    const inserted = await sql`
      INSERT INTO activities (deal_id, client_id, quote_id, type, title, body, due_at, created_by_user_id)
      VALUES (
        ${d.dealId},
        ${Number(dealRows[0].client_id)},
        ${d.quoteId ?? null},
        ${d.type},
        ${d.title},
        ${d.body},
        ${dueAt},
        ${auth.session.id}
      )
      RETURNING *, ${auth.session.fullName}::text AS created_by_name
    `;

    return NextResponse.json(
      { activity: mapActivityRow(inserted[0] as Record<string, unknown>) },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create activity error:", err);
    return NextResponse.json(
      { error: "No se pudo registrar la actividad." },
      { status: 500 }
    );
  }
}
