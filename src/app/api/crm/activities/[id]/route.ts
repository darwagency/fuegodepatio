import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { isValidId } from "@/lib/crm/constants";
import { mapActivityRow } from "@/lib/crm/mappers";

const patchActivitySchema = z.object({
  completed: z.boolean().optional(),
  title: z.string().trim().min(1).max(220).optional(),
  body: z.string().trim().max(4000).optional(),
  dueAt: z.string().nullable().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const activityId = isValidId(rawId);
  if (!activityId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = patchActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const fields: string[] = [];
    const values: unknown[] = [];

    if (d.completed !== undefined) {
      values.push(d.completed ? new Date().toISOString() : null);
      fields.push(`completed_at = $${values.length}`);
    }
    if (d.title !== undefined) {
      values.push(d.title);
      fields.push(`title = $${values.length}`);
    }
    if (d.body !== undefined) {
      values.push(d.body);
      fields.push(`body = $${values.length}`);
    }
    if (d.dueAt !== undefined) {
      values.push(d.dueAt ? new Date(d.dueAt).toISOString() : null);
      fields.push(`due_at = $${values.length}`);
    }

    if (fields.length === 0) {
      return NextResponse.json({ error: "Sin cambios" }, { status: 400 });
    }

    values.push(activityId);
    const sql = getSql();
    const updated = await sql.query(
      `UPDATE activities SET ${fields.join(", ")} WHERE id = $${values.length} RETURNING *`,
      values
    );

    if (updated.length === 0) {
      return NextResponse.json(
        { error: "Actividad no encontrada" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      activity: mapActivityRow(updated[0] as Record<string, unknown>),
    });
  } catch (err) {
    console.error("Update activity error:", err);
    return NextResponse.json(
      { error: "No se pudo actualizar la actividad." },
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
  const activityId = isValidId(rawId);
  if (!activityId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const deleted = await sql`
      DELETE FROM activities WHERE id = ${activityId} RETURNING id
    `;
    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "Actividad no encontrada" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete activity error:", err);
    return NextResponse.json(
      { error: "No se pudo eliminar la actividad." },
      { status: 500 }
    );
  }
}
