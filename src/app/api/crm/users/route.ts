import { NextRequest, NextResponse } from "next/server";
import { asc, eq, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { crmUsers } from "@/lib/db/schema";
import { hashPassword, requireApiSession } from "@/lib/crm/auth";

const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Mínimo 3 caracteres")
    .max(40)
    .regex(/^[a-z0-9._-]+$/, "Usa solo letras minúsculas, números, puntos o guiones"),
  email: z.string().trim().toLowerCase().email("Correo inválido"),
  fullName: z.string().trim().min(2, "Nombre requerido").max(100),
  role: z.enum(["admin", "comercial", "produccion"]).default("comercial"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

export async function GET() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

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

  return NextResponse.json({
    users: rows.map((u) => ({
      ...u,
      id: Number(u.id),
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      createdAt: u.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  if (auth.session.role !== "admin") {
    return NextResponse.json(
      { error: "Solo administradores pueden crear usuarios." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = await db
      .select({ id: crmUsers.id })
      .from(crmUsers)
      .where(
        or(
          eq(crmUsers.username, parsed.data.username),
          eq(crmUsers.email, parsed.data.email)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Ya existe un usuario con ese nombre o correo." },
        { status: 409 }
      );
    }

    const [created] = await db
      .insert(crmUsers)
      .values({
        username: parsed.data.username,
        email: parsed.data.email,
        fullName: parsed.data.fullName,
        role: parsed.data.role,
        passwordHash: hashPassword(parsed.data.password),
      })
      .returning({
        id: crmUsers.id,
        username: crmUsers.username,
        email: crmUsers.email,
        fullName: crmUsers.fullName,
        role: crmUsers.role,
        isActive: crmUsers.isActive,
        lastLoginAt: crmUsers.lastLoginAt,
        createdAt: crmUsers.createdAt,
      });

    return NextResponse.json(
      {
        user: {
          ...created,
          id: Number(created.id),
          lastLoginAt: created.lastLoginAt
            ? created.lastLoginAt.toISOString()
            : null,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create user error:", err);
    return NextResponse.json(
      { error: "No se pudo crear el usuario." },
      { status: 500 }
    );
  }
}
