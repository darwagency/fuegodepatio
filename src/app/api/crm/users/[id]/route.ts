import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { crmUsers } from "@/lib/db/schema";
import { hashPassword, requireApiSession } from "@/lib/crm/auth";
import { isValidId } from "@/lib/crm/constants";

const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  role: z.enum(["admin", "comercial", "produccion"]).optional(),
  isActive: z.boolean().optional(),
  newPassword: z.string().min(8).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  if (auth.session.role !== "admin") {
    return NextResponse.json(
      { error: "Solo administradores pueden modificar usuarios." },
      { status: 403 }
    );
  }

  const { id: rawId } = await params;
  const userId = isValidId(rawId);
  if (!userId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.fullName !== undefined) updates.fullName = parsed.data.fullName;
    if (parsed.data.role !== undefined) updates.role = parsed.data.role;
    if (parsed.data.isActive !== undefined) {
      if (userId === auth.session.id && parsed.data.isActive === false) {
        return NextResponse.json(
          { error: "No puedes desactivar tu propia cuenta." },
          { status: 400 }
        );
      }
      updates.isActive = parsed.data.isActive;
    }
    if (parsed.data.newPassword) {
      updates.passwordHash = hashPassword(parsed.data.newPassword);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Sin cambios para aplicar" }, { status: 400 });
    }

    const db = getDb();
    const [updated] = await db
      .update(crmUsers)
      .set(updates)
      .where(eq(crmUsers.id, userId))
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

    if (!updated) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        ...updated,
        id: Number(updated.id),
        lastLoginAt: updated.lastLoginAt
          ? updated.lastLoginAt.toISOString()
          : null,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Update user error:", err);
    return NextResponse.json(
      { error: "No se pudo actualizar el usuario." },
      { status: 500 }
    );
  }
}
