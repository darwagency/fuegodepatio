import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function hashPassword(plain) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(plain, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt:${salt.toString("hex")}:${derived.toString("hex")}`;
}
async function main() {
  loadEnvLocal();
  const dbUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("Missing DATABASE_URL_UNPOOLED / DATABASE_URL");
    process.exit(1);
  }
  const sql = neon(dbUrl);

  console.log("Applying idempotent schema migration...");

  await sql`
    CREATE TABLE IF NOT EXISTS crm_users (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      username text NOT NULL UNIQUE,
      email text NOT NULL UNIQUE,
      full_name text NOT NULL,
      role text NOT NULL DEFAULT 'comercial' CHECK (role IN ('admin', 'comercial', 'produccion')),
      password_hash text NOT NULL,
      is_active boolean NOT NULL DEFAULT true,
      last_login_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS crm_sessions (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id bigint NOT NULL REFERENCES crm_users(id) ON DELETE CASCADE,
      token_hash text NOT NULL UNIQUE,
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS crm_sessions_user_id_idx ON crm_sessions (user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS crm_sessions_expires_at_idx ON crm_sessions (expires_at)`;

  await sql`
    CREATE TABLE IF NOT EXISTS clients (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name text NOT NULL,
      company text NOT NULL DEFAULT '',
      rut text NOT NULL DEFAULT '',
      phone text NOT NULL DEFAULT '',
      email text NOT NULL DEFAULT '',
      comuna text NOT NULL DEFAULT '',
      client_type text NOT NULL DEFAULT 'particular' CHECK (client_type IN ('novios', 'empresa', 'particular', 'productora')),
      source text NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'whatsapp', 'instagram', 'matrimonios_cl', 'referido', 'otro')),
      notes text NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS clients_phone_idx ON clients (phone)`;
  await sql`CREATE INDEX IF NOT EXISTS clients_email_idx ON clients (email)`;
  await sql`CREATE INDEX IF NOT EXISTS clients_created_at_idx ON clients (created_at DESC)`;

  await sql`
    CREATE TABLE IF NOT EXISTS deals (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      client_id bigint NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      title text NOT NULL,
      stage text NOT NULL DEFAULT 'nuevo_lead' CHECK (stage IN ('nuevo_lead', 'contactado', 'cotizado', 'negociacion', 'reservado', 'en_produccion', 'completado', 'perdido')),
      priority text NOT NULL DEFAULT 'media' CHECK (priority IN ('baja', 'media', 'alta')),
      event_type text NOT NULL DEFAULT 'otro',
      event_type_custom text NOT NULL DEFAULT '',
      event_date date,
      time_range text NOT NULL DEFAULT '',
      comuna text NOT NULL DEFAULT '',
      venue_name text NOT NULL DEFAULT '',
      work_space text NOT NULL DEFAULT '',
      pax integer NOT NULL DEFAULT 50 CHECK (pax >= 1),
      channel text NOT NULL DEFAULT 'directo',
      interested_gastronomy text[] NOT NULL DEFAULT '{}',
      interested_extras text[] NOT NULL DEFAULT '{}',
      estimated_value_clp bigint NOT NULL DEFAULT 0,
      next_follow_up_at timestamptz,
      lost_reason text NOT NULL DEFAULT '',
      notes text NOT NULL DEFAULT '',
      created_by_user_id bigint REFERENCES crm_users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS deals_client_id_idx ON deals (client_id)`;
  await sql`CREATE INDEX IF NOT EXISTS deals_created_by_user_id_idx ON deals (created_by_user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS deals_stage_event_date_idx ON deals (stage, event_date)`;
  await sql`CREATE INDEX IF NOT EXISTS deals_event_date_partial_idx ON deals (event_date) WHERE event_date IS NOT NULL`;
  await sql`CREATE INDEX IF NOT EXISTS deals_next_follow_up_partial_idx ON deals (next_follow_up_at) WHERE next_follow_up_at IS NOT NULL`;

  await sql`
    CREATE TABLE IF NOT EXISTS quotes (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      quote_number text NOT NULL UNIQUE,
      version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
      client_id bigint REFERENCES clients(id) ON DELETE SET NULL,
      deal_id bigint REFERENCES deals(id) ON DELETE SET NULL,
      status text NOT NULL DEFAULT 'borrador' CHECK (status IN ('borrador', 'enviada', 'aprobada', 'rechazada', 'vencida')),
      format text NOT NULL DEFAULT 'libre',
      event_title text NOT NULL DEFAULT '',
      client_name text NOT NULL DEFAULT '',
      event_date date,
      pax integer NOT NULL DEFAULT 50 CHECK (pax >= 1),
      location text NOT NULL DEFAULT '',
      neto_clp bigint NOT NULL DEFAULT 0,
      iva_clp bigint NOT NULL DEFAULT 0,
      total_clp bigint NOT NULL DEFAULT 0,
      price_per_pax_clp bigint NOT NULL DEFAULT 0,
      include_iva boolean NOT NULL DEFAULT false,
      meat_total_kg numeric(8,2) NOT NULL DEFAULT 0,
      total_bocados integer NOT NULL DEFAULT 0,
      total_staff integer NOT NULL DEFAULT 0,
      document_json jsonb NOT NULL,
      sent_at timestamptz,
      approved_at timestamptz,
      created_by_user_id bigint REFERENCES crm_users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS quotes_client_id_idx ON quotes (client_id)`;
  await sql`CREATE INDEX IF NOT EXISTS quotes_deal_id_idx ON quotes (deal_id)`;
  await sql`CREATE INDEX IF NOT EXISTS quotes_created_by_user_id_idx ON quotes (created_by_user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS quotes_status_updated_at_idx ON quotes (status, updated_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS quotes_event_date_partial_idx ON quotes (event_date) WHERE event_date IS NOT NULL`;

  await sql`
    CREATE TABLE IF NOT EXISTS payments (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      deal_id bigint NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
      quote_id bigint REFERENCES quotes(id) ON DELETE SET NULL,
      label text NOT NULL,
      percentage numeric(5,2),
      amount_clp bigint NOT NULL,
      due_date date,
      paid_at timestamptz,
      status text NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'pagado', 'vencido', 'anulado')),
      payment_method text NOT NULL DEFAULT 'transferencia' CHECK (payment_method IN ('transferencia', 'efectivo', 'tarjeta', 'cheque', 'otro')),
      reference text NOT NULL DEFAULT '',
      notes text NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS payments_deal_id_idx ON payments (deal_id)`;
  await sql`CREATE INDEX IF NOT EXISTS payments_quote_id_idx ON payments (quote_id)`;
  await sql`CREATE INDEX IF NOT EXISTS payments_status_due_date_idx ON payments (status, due_date)`;

  await sql`
    CREATE TABLE IF NOT EXISTS activities (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      deal_id bigint NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
      client_id bigint NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      quote_id bigint REFERENCES quotes(id) ON DELETE SET NULL,
      type text NOT NULL DEFAULT 'nota' CHECK (type IN ('nota', 'llamada', 'whatsapp', 'correo', 'reunion', 'degustacion', 'tarea', 'sistema')),
      title text NOT NULL,
      body text NOT NULL DEFAULT '',
      due_at timestamptz,
      completed_at timestamptz,
      created_by_user_id bigint REFERENCES crm_users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS activities_deal_id_created_at_idx ON activities (deal_id, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS activities_client_id_created_at_idx ON activities (client_id, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS activities_quote_id_idx ON activities (quote_id)`;
  await sql`CREATE INDEX IF NOT EXISTS activities_created_by_user_id_idx ON activities (created_by_user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS activities_open_tasks_due_idx ON activities (due_at) WHERE due_at IS NOT NULL AND completed_at IS NULL`;

  await sql`
    CREATE TABLE IF NOT EXISTS crm_settings (
      key text PRIMARY KEY,
      value jsonb NOT NULL DEFAULT '{}'::jsonb,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;

  for (const tbl of ["clients", "deals", "quotes", "payments", "activities"]) {
    await sql.query(`
      ALTER TABLE ${tbl}
      ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false
    `);
  }

  // Updated-at trigger function & idempotent triggers
  await sql`
    CREATE OR REPLACE FUNCTION set_updated_at()
    RETURNS trigger AS $$
    BEGIN
      NEW.updated_at = now();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
  `;

  for (const tbl of ["crm_users", "clients", "deals", "quotes", "payments"]) {
    const trigName = `${tbl}_set_updated_at`;
    await sql.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_trigger WHERE tgname = '${trigName}'
        ) THEN
          CREATE TRIGGER ${trigName}
          BEFORE UPDATE ON ${tbl}
          FOR EACH ROW
          EXECUTE FUNCTION set_updated_at();
        END IF;
      END $$;
    `);
  }

  await sql`
    INSERT INTO crm_settings (key, value)
    VALUES (
      'enabled_modules',
      '{"pipeline":true,"calendario":true,"clientes":true,"cotizador":true,"cotizaciones":true,"pagos":true}'::jsonb
    )
    ON CONFLICT (key) DO NOTHING
  `;

  // Seed admin user if none exist
  const [{ count: userCountStr }] = await sql`SELECT count(*)::text AS count FROM crm_users`;
  if (Number(userCountStr) === 0) {
    const passwordHash = hashPassword("Fuego2026!");
    await sql`
      INSERT INTO crm_users (username, email, full_name, role, password_hash)
      VALUES ('admin', 'fuego.de.patio@gmail.com', 'Equipo Fuego de Patio', 'admin', ${passwordHash})
    `;
    console.log("Seeded initial admin user (username: admin)");
  } else {
    console.log("crm_users already populated; skipping admin seed");
  }

  console.log("Schema ready. Use POST /api/crm/demo or src/lib/crm/demo-seed.ts to load the single removable demo example.");
  console.log("Migration complete!");
}

main().catch((err) => {
  console.error("Migration error:", err.message || err);
  process.exit(1);
});
