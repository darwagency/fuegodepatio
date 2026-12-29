import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { normalizeEnabledModules } from "@/lib/crm/constants";
import { getEnabledModules } from "@/lib/crm/queries";

const modulesSchema = z.object({
  enabledModules: z.object({
    pipeline: z.boolean(),
    calendario: z.boolean(),
    clientes: z.boolean(),
    cotizador: z.boolean(),
    cotizaciones: z.boolean(),
    pagos: z.boolean(),
  }),
});

export async function GET() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const enabledModules = await getEnabledModules();
    return NextResponse.json({ enabledModules });
  } catch (err) {
    console.error("Get settings error:", err);
    return NextResponse.json(
      { error: "No se pudo cargar la configuración de módulos." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  if (auth.session.role !== "admin") {
    return NextResponse.json(
      { error: "Solo administradores pueden modificar los módulos." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = modulesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Configuración de módulos inválida." },
        { status: 400 }
      );
    }

    const clean = normalizeEnabledModules(parsed.data.enabledModules);
    const sql = getSql();
    await sql`
      INSERT INTO crm_settings (key, value, updated_at)
      VALUES ('enabled_modules', ${JSON.stringify(clean)}::jsonb, now())
      ON CONFLICT (key) DO UPDATE
      SET value = EXCLUDED.value, updated_at = now()
    `;

    return NextResponse.json({ enabledModules: clean });
  } catch (err) {
    console.error("Update settings error:", err);
    return NextResponse.json(
      { error: "No se pudo guardar la configuración de módulos." },
      { status: 500 }
    );
  }
}
