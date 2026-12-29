import crypto from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { crmSessions, crmUsers } from "@/lib/db/schema";
import type { UserRole } from "./constants";

export const SESSION_COOKIE_NAME = "fdp_crm_session";

export interface CrmSessionUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(plain, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt:${salt.toString("hex")}:${derived.toString("hex")}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  try {
    const parts = stored.split(":");
    if (parts.length !== 3 || parts[0] !== "scrypt") return false;
    const salt = Buffer.from(parts[1], "hex");
    const expected = Buffer.from(parts[2], "hex");
    const actual = crypto.scryptSync(plain, salt, expected.length, {
      N: 16384,
      r: 8,
      p: 1,
    });
    return (
      actual.length === expected.length &&
      crypto.timingSafeEqual(actual, expected)
    );
  } catch {
    return false;
  }
}

export function hashSessionToken(token: string): string {
  const secret = process.env.CRM_SESSION_SECRET || "fdp-crm-dev-secret-key";
  return crypto.createHmac("sha256", secret).update(token).digest("hex");
}

function isSecureCookie(): boolean {
  // Allow HTTP localhost during local production testing (`next start`) if explicitly running on HTTP?
  // Wait: modern browsers treat localhost as secure, so Secure cookies work on http://localhost
  // EXCEPT curl over plain HTTP! Check VERCEL or HTTPS environment cleanly.
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV === "production") {
    return true;
  }
  return process.env.COOKIE_SECURE === "true";
}

export async function createSession(userId: number, remember = true): Promise<string> {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const ttlMs = (remember ? 30 : 1) * 24 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);

  const db = getDb();
  await db.insert(crmSessions).values({
    userId,
    tokenHash,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    expires: expiresAt,
  });

  return token;
}

export const getSession = cache(async (): Promise<CrmSessionUser | null> => {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const tokenHash = hashSessionToken(token);
    const db = getDb();
    const rows = await db
      .select({
        id: crmUsers.id,
        username: crmUsers.username,
        email: crmUsers.email,
        fullName: crmUsers.fullName,
        role: crmUsers.role,
      })
      .from(crmSessions)
      .innerJoin(crmUsers, eq(crmSessions.userId, crmUsers.id))
      .where(
        and(
          eq(crmSessions.tokenHash, tokenHash),
          gt(crmSessions.expiresAt, new Date()),
          eq(crmUsers.isActive, true)
        )
      )
      .limit(1);

    if (rows.length === 0) return null;
    const row = rows[0];
    return {
      id: Number(row.id),
      username: row.username,
      email: row.email,
      fullName: row.fullName,
      role: row.role as UserRole,
    };
  } catch {
    return null;
  }
});

export async function requireApiSession(): Promise<
  | { session: CrmSessionUser; error: null }
  | { session: null; error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      session: null,
      error: NextResponse.json({ error: "No autorizado" }, { status: 401 }),
    };
  }
  return { session, error: null };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    try {
      const tokenHash = hashSessionToken(token);
      const db = getDb();
      await db.delete(crmSessions).where(eq(crmSessions.tokenHash, tokenHash));
    } catch {
      // Ignore cleanup errors
    }
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: 0,
  });
}
