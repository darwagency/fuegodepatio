import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { clearDemoData, seedSingleDemoExample } from "@/lib/crm/demo-seed";

export async function POST() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const sql = getSql();
    const res = await seedSingleDemoExample(sql, auth.session.id);
    return NextResponse.json({ ok: true, ...res }, { status: 201 });
  } catch (err) {
    console.error("Seed demo error:", err);
    return NextResponse.json(
      { error: "No se pudo cargar el ejemplo de prueba." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const sql = getSql();
    const deleted = await clearDemoData(sql);
    return NextResponse.json({ ok: true, deleted });
  } catch (err) {
    console.error("Clear demo error:", err);
    return NextResponse.json(
      { error: "No se pudieron eliminar los datos de prueba." },
      { status: 500 }
    );
  }
}
