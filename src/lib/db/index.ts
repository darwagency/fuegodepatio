import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

type SqlClient = ReturnType<typeof neon<false, false>>;
type DrizzleDb = ReturnType<typeof drizzle<typeof schema>>;

let _sql: SqlClient | null = null;
let _db: DrizzleDb | null = null;

function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured. Add it to .env.local or Vercel project environment variables."
    );
  }
  return url;
}

/**
 * Lazy Neon HTTP SQL client (safe during Next.js build when env vars may be absent).
 */
export function getSql(): SqlClient {
  if (!_sql) {
    _sql = neon(requireDatabaseUrl());
  }
  return _sql;
}

/**
 * Lazy Drizzle ORM client backed by Neon HTTP (no Proxy wrapper).
 */
export function getDb(): DrizzleDb {
  if (!_db) {
    _db = drizzle(getSql(), { schema });
  }
  return _db;
}
