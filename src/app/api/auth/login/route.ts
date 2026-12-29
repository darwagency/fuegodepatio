import { NextRequest, NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { crmUsers } from "@/lib/db/schema";
import { createSession, verifyPassword } from "@/lib/crm/auth";

const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Ingresa tu usuario o correo"),
  password: z.string().min(1, "Ingresa tu contraseña"),
  remember: z.boolean().optional().default(true),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      metric("crm.auth.login", 1, { outcome: "invalid" });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const identifierLower = parsed.data.identifier.toLowerCase();
    const db = getDb();
    const rows = await db
      .select()
      .from(crmUsers)
      .where(
        or(
          eq(crmUsers.username, identifierLower),
          eq(crmUsers.email, identifierLower)
        )
      )
      .limit(1);

    const user = rows[0];
    if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
      metric("crm.auth.login", 1, { outcome: "denied" });
      return NextResponse.json(
        { error: "Usuario o contraseña incorrectos." },
        { status: 401 }
      );
    }

    await createSession(Number(user.id), parsed.data.remember);
    await db
      .update(crmUsers)
      .set({ lastLoginAt: new Date() })
      .where(eq(crmUsers.id, Number(user.id)));

    metric("crm.auth.login", 1, { outcome: "success" });

    return NextResponse.json({
      user: {
        id: Number(user.id),
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    metric("crm.auth.login", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "No se pudo iniciar sesión. Verifica la conexión a la base de datos." },
      { status: 500 }
    );
  }
}
