import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { crmUsers } from "@/lib/db/schema";
import { hashPassword, requireApiSession, verifyPassword } from "@/lib/crm/auth";

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Ingresa tu contraseña actual"),
  newPassword: z
    .string()
    .min(8, "La nueva contraseña debe tener al menos 8 caracteres"),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = passwordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const db = getDb();
    const [user] = await db
      .select()
      .from(crmUsers)
      .where(eq(crmUsers.id, auth.session.id))
      .limit(1);

    if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
      return NextResponse.json(
        { error: "La contraseña actual no es correcta." },
        { status: 400 }
      );
    }

    await db
      .update(crmUsers)
      .set({ passwordHash: hashPassword(parsed.data.newPassword) })
      .where(eq(crmUsers.id, auth.session.id));

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Password change error:", err);
    return NextResponse.json(
      { error: "No se pudo actualizar la contraseña." },
      { status: 500 }
    );
  }
}
