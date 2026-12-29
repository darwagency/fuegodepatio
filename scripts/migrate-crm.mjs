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

function buildSeedQuote1Doc() {
  // Matrimonio Valentina & Tomás — 120 PAX, Buffet del Asador + Cordero + Granja Matilde
  return {
    schemaVersion: "1.1.0",
    app: "fuego-de-patio-cotizador",
    updatedAt: new Date().toISOString(),
    meta: {
      quoteId: "FDP-2027-0001",
      version: 1,
      status: "aprobada",
      templateName: "Buffet del Asador Matrimonio 120 PAX",
    },
    event: {
      clientName: "Valentina & Tomás",
      eventTitle: "Matrimonio Valentina & Tomás",
      eventType: "matrimonio",
      eventTypeCustom: "",
      date: "2027-03-20",
      timeRange: "13:00 a 01:00 hrs",
      location: "Yumbel (Granja Matilde)",
      workSpace: "Parcela / Aire libre",
      pax: 120,
      contactPhone: "+56 9 8412 3340",
      contactEmail: "valentina.tomas2027@gmail.com",
      channel: "directo",
      season: "2026 - 2027",
      notes: "Ceremonia al aire libre en la viña. 8 invitados vegetarianos.",
      customFields: [
        {
          id: "cf-seed-1",
          label: "Hora de montaje",
          value: "Viernes 19 de marzo, 15:00 hrs",
          showInPdf: true,
        },
      ],
    },
    format: "buffet_asador",
    pricing: {
      basePricePerPax: {
        libre: 0,
        piqueo_parrilla: 42000,
        buffet_asador: 48000,
        coctel_malon: 0,
      },
      scaleTiers: [
        { minPax: 1, maxPax: 35, factor: 1.2, label: "Evento íntimo (≤35 PAX)" },
        { minPax: 36, maxPax: 80, factor: 1.0, label: "Estándar (36–80 PAX)" },
        { minPax: 81, maxPax: 120, factor: 0.95, label: "Gran evento (81–120 PAX)" },
        { minPax: 121, maxPax: 9999, factor: 0.85, label: "Masivo (>120 PAX)" },
      ],
      scaleOverride: null,
      bocadoUnitPrice: 2375,
      mediterraneaPerPax: 4500,
      corderoUnitPrice: 280000,
      postresPerPax: 3500,
      cafePerPax: 1500,
      mocktailsPerPax: 2000,
      aperitivoBarraPerPax: 5500,
      barraSoloServicioFixed: 120000,
      trasnochePerPax: 4500,
      vajillaCompletaPerPax: 4500,
      mobiliarioComedorPerPax: 6000,
    },
    menu: {
      meatGramsPerPax: 450,
      meatFixedTotalKg: null,
      selectedCuts: [
        "Tapabarriga a la leña / enjaulada",
        "Bife paleta a las brasas",
        "Costillar de cerdo ahumado al cilindro",
        "Pechuga de pollo enlozada / a las brasas",
        "Longanizas artesanales",
      ],
      corderoCount: 1,
      cocktail: {
        enabled: true,
        mode: "per_pax",
        bocadosPerPax: 6,
        fixedTotalBocados: 720,
        selectedItems: [
          "cev_salmon",
          "bro_camaron_tempura",
          "bru_damasco_serrano",
          "emp_mechada_queso",
          "gre_pastelera_ave",
          "qui_espinaca_queso",
        ],
        customItems: [],
      },
      mediterranea: false,
      hotSides: [
        "Especiales veggies (asados, rellenos, ratatouille y confitados en sartén de hierro)",
        "Puré de zapallo camote al rescoldo",
        "Pastelera de choclo",
      ],
      coldSides: [
        "Chilena (tomate, cebolla blanca y cilantro)",
        "La Chocla (choclo desgranado, palmito, ciboulette y lactonesa)",
        "Coleslaw (repollo morado, blanco, zanahoria y salsa yogur jengibre)",
        "Verde Hidropónica (lechuga hidropónica, rúcula, berros y dressing limón eneldo)",
        "Mediterránea (quinoa tricolor, cherry, pepino, aceitunas y queso)",
        "Carpaccio Veggie (betarraga, pepino, zucchini y dressing limón alcaparra)",
      ],
      mesonCampestre: false,
      desserts: {
        enabled: true,
        unitsPerPax: 3,
        selectedItems: ["Leche asada", "Tiramisú siciliano", "Panna cotta de frutos rojos"],
      },
      coffeeStation: true,
      drinks: {
        mode: "barra_completa",
        mocktails: true,
        selectedSpirits: ["Pisco", "Whisky", "Gin", "Ron"],
        notes: "Barra abierta 5 horas + mocktails sin alcohol en recepción.",
      },
      trasnoche: { enabled: false, items: [] },
      tableware: "vajilla_completa",
      diningFurniture: false,
    },
    staffing: {
      autoCalculate: true,
      chefAsador: 2,
      cocineros: 6,
      copero: 1,
      garzones: 8,
      barman: 1,
      ayudanteBarman: 1,
      encargadoSalon: 1,
    },
    extras: [],
    customItems: [],
    customSections: [],
    scope: { mode: "auto_plus_custom", customIncluded: [], customNotIncluded: [] },
    venue: { venueId: "granja_matilde", optionId: "arriendo", customPrice: null },
    logistics: {
      travelZone: "alrededores",
      travelFee: 120000,
      travelNotes: "Traslado equipo y parrillas a Granja Matilde, Yumbel.",
    },
    commercial: {
      matrimoniosClDiscount: false,
      extraDiscountType: "fixed",
      extraDiscountValue: 0,
      manualAdjustment: 0,
      manualAdjustmentReason: "",
      includeIva: false,
      validityDays: 30,
      paymentSchedule: [30, 30, 40],
      customTermsNotes: "",
      disabledStandardTerms: [],
      customClauses: [],
      pdfOptions: {
        headerLabel: "PROPUESTA DE MATRIMONIO",
        pricingDisplay: "detallado",
        showUnitPrices: true,
        showTerms: true,
      },
    },
  };
}

function buildSeedQuote2Doc() {
  // Evento Corporativo Constructora Biobío — 80 PAX, Piqueo Parrilla + Club Militar
  return {
    schemaVersion: "1.1.0",
    app: "fuego-de-patio-cotizador",
    updatedAt: new Date().toISOString(),
    meta: {
      quoteId: "FDP-2027-0002",
      version: 1,
      status: "enviada",
      templateName: "Piqueo Parrilla Corporativo 80 PAX",
    },
    event: {
      clientName: "Constructora Biobío SpA",
      eventTitle: "Aniversario Equipo Constructora Biobío",
      eventType: "corporativo",
      eventTypeCustom: "",
      date: "2027-02-12",
      timeRange: "13:00 a 19:00 hrs",
      location: "San Pedro de la Paz (Club Militar)",
      workSpace: "Salón / Centro de eventos",
      pax: 80,
      contactPhone: "+56 9 9234 5511",
      contactEmail: "rrhh@constructorabiobio.cl",
      channel: "directo",
      season: "2026 - 2027",
      notes: "Requieren factura con 19% IVA. Incluir proyector para presentación anual.",
      customFields: [
        {
          id: "cf-seed-2",
          label: "RUT / Razón Social",
          value: "76.842.190-4 · Constructora Biobío SpA",
          showInPdf: true,
        },
      ],
    },
    format: "piqueo_parrilla",
    pricing: {
      basePricePerPax: {
        libre: 0,
        piqueo_parrilla: 42000,
        buffet_asador: 48000,
        coctel_malon: 0,
      },
      scaleTiers: [
        { minPax: 1, maxPax: 35, factor: 1.2, label: "Evento íntimo (≤35 PAX)" },
        { minPax: 36, maxPax: 80, factor: 1.0, label: "Estándar (36–80 PAX)" },
        { minPax: 81, maxPax: 120, factor: 0.95, label: "Gran evento (81–120 PAX)" },
        { minPax: 121, maxPax: 9999, factor: 0.85, label: "Masivo (>120 PAX)" },
      ],
      scaleOverride: null,
      bocadoUnitPrice: 2375,
      mediterraneaPerPax: 4500,
      corderoUnitPrice: 280000,
      postresPerPax: 3500,
      cafePerPax: 1500,
      mocktailsPerPax: 2000,
      aperitivoBarraPerPax: 5500,
      barraSoloServicioFixed: 120000,
      trasnochePerPax: 4500,
      vajillaCompletaPerPax: 4500,
      mobiliarioComedorPerPax: 6000,
    },
    menu: {
      meatGramsPerPax: 450,
      meatFixedTotalKg: null,
      selectedCuts: [
        "Tapabarriga a la leña / enjaulada",
        "Bife paleta a las brasas",
        "Costillar de cerdo ahumado al cilindro",
        "Pechuga de pollo enlozada / a las brasas",
        "Longanizas artesanales",
      ],
      corderoCount: 0,
      cocktail: {
        enabled: false,
        mode: "per_pax",
        bocadosPerPax: 6,
        fixedTotalBocados: 480,
        selectedItems: [],
        customItems: [],
      },
      mediterranea: false,
      hotSides: [],
      coldSides: [],
      mesonCampestre: true,
      desserts: { enabled: false, unitsPerPax: 3, selectedItems: [] },
      coffeeStation: true,
      drinks: {
        mode: "solo_servicio",
        mocktails: false,
        selectedSpirits: [],
        notes: "Bebestibles aportados por la empresa. Incluye barman y cristalería de barra.",
      },
      trasnoche: { enabled: false, items: [] },
      tableware: "desechables",
      diningFurniture: false,
    },
    staffing: {
      autoCalculate: true,
      chefAsador: 1,
      cocineros: 3,
      copero: 1,
      garzones: 5,
      barman: 1,
      ayudanteBarman: 0,
      encargadoSalon: 1,
    },
    extras: [
      { id: "shop_cerveza_30l", qty: 1 },
      { id: "data_telon", qty: 1 },
    ],
    customItems: [],
    customSections: [],
    scope: { mode: "auto_plus_custom", customIncluded: [], customNotIncluded: [] },
    venue: { venueId: "club_militar", optionId: "salon_terraza", customPrice: null },
    logistics: {
      travelZone: "gran_concepcion",
      travelFee: 0,
      travelNotes: "",
    },
    commercial: {
      matrimoniosClDiscount: false,
      extraDiscountType: "fixed",
      extraDiscountValue: 0,
      manualAdjustment: 0,
      manualAdjustmentReason: "",
      includeIva: true,
      validityDays: 30,
      paymentSchedule: [30, 30, 40],
      customTermsNotes: "Emisión de factura electrónica contra orden de compra.",
      disabledStandardTerms: [],
      customClauses: [],
      pdfOptions: {
        headerLabel: "COTIZACIÓN CORPORATIVA",
        pricingDisplay: "detallado",
        showUnitPrices: true,
        showTerms: true,
      },
    },
  };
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

  // Seed admin user if none exist
  const [{ count: userCountStr }] = await sql`SELECT count(*)::text AS count FROM crm_users`;
  let adminId;
  if (Number(userCountStr) === 0) {
    const passwordHash = hashPassword("Fuego2026!");
    const [admin] = await sql`
      INSERT INTO crm_users (username, email, full_name, role, password_hash)
      VALUES ('admin', 'fuego.de.patio@gmail.com', 'Equipo Fuego de Patio', 'admin', ${passwordHash})
      RETURNING id
    `;
    adminId = Number(admin.id);
    console.log("Seeded initial admin user (username: admin)");
  } else {
    const [existing] = await sql`SELECT id FROM crm_users ORDER BY id ASC LIMIT 1`;
    adminId = Number(existing.id);
    console.log("crm_users already populated; skipping admin seed");
  }

  // Seed sample Biobío CRM records only if clients table is empty
  const [{ count: clientCountStr }] = await sql`SELECT count(*)::text AS count FROM clients`;
  if (Number(clientCountStr) === 0) {
    console.log("Seeding 3 sample Biobío catering deals...");

    // 1. Matrimonio Valentina & Tomás (reservado)
    const [c1] = await sql`
      INSERT INTO clients (name, company, phone, email, comuna, client_type, source, notes)
      VALUES (
        'Valentina & Tomás',
        '',
        '+56 9 8412 3340',
        'valentina.tomas2027@gmail.com',
        'Yumbel',
        'novios',
        'matrimonios_cl',
        'Prefieren contacto por WhatsApp después de las 18:00 hrs.'
      )
      RETURNING id
    `;

    const q1Neto = 10052000;
    const [d1] = await sql`
      INSERT INTO deals (
        client_id, title, stage, priority, event_type, event_date, time_range,
        comuna, venue_name, work_space, pax, channel, interested_gastronomy,
        interested_extras, estimated_value_clp, next_follow_up_at, notes, created_by_user_id
      )
      VALUES (
        ${Number(c1.id)},
        'Matrimonio Valentina & Tomás',
        'reservado',
        'alta',
        'matrimonio',
        '2027-03-20',
        '13:00 a 01:00 hrs',
        'Yumbel',
        'Granja Matilde',
        'Parcela / Aire libre',
        120,
        'directo',
        ARRAY['Buffet del Asador', 'Cordero al palo', 'Cóctel Extendido', 'Servicio de Barra'],
        ARRAY['Producción Integral'],
        ${q1Neto},
        now() + interval '14 days',
        'Ceremonia al aire libre en la viña. 8 invitados vegetarianos.',
        ${adminId}
      )
      RETURNING id
    `;

    const q1Doc = buildSeedQuote1Doc();
    const [q1] = await sql`
      INSERT INTO quotes (
        quote_number, version, client_id, deal_id, status, format,
        event_title, client_name, event_date, pax, location,
        neto_clp, iva_clp, total_clp, price_per_pax_clp, include_iva,
        meat_total_kg, total_bocados, total_staff, document_json,
        sent_at, approved_at, created_by_user_id
      )
      VALUES (
        'FDP-2027-0001', 1, ${Number(c1.id)}, ${Number(d1.id)}, 'aprobada', 'buffet_asador',
        'Matrimonio Valentina & Tomás', 'Valentina & Tomás', '2027-03-20', 120, 'Yumbel (Granja Matilde)',
        ${q1Neto}, 0, ${q1Neto}, ${Math.round(q1Neto / 120)}, false,
        54.0, 720, 20, ${JSON.stringify(q1Doc)}::jsonb,
        now() - interval '12 days', now() - interval '5 days', ${adminId}
      )
      RETURNING id
    `;

    const c1Cuota1 = Math.round(q1Neto * 0.3);
    const c1Cuota2 = Math.round(q1Neto * 0.3);
    const c1Cuota3 = q1Neto - c1Cuota1 - c1Cuota2;

    await sql`
      INSERT INTO payments (deal_id, quote_id, label, percentage, amount_clp, due_date, paid_at, status, payment_method, reference, notes)
      VALUES
        (${Number(d1.id)}, ${Number(q1.id)}, 'Cuota 1 - Abono reserva (30%)', 30, ${c1Cuota1}, CURRENT_DATE - 5, now() - interval '5 days', 'pagado', 'transferencia', 'TEF-88412', 'Congela fecha en Granja Matilde'),
        (${Number(d1.id)}, ${Number(q1.id)}, 'Cuota 2 - Segundo abono (30%)', 30, ${c1Cuota2}, CURRENT_DATE + 25, NULL, 'pendiente', 'transferencia', '', '30 días después del primer abono'),
        (${Number(d1.id)}, ${Number(q1.id)}, 'Cuota 3 - Saldo final (40%)', 40, ${c1Cuota3}, '2027-03-05', NULL, 'pendiente', 'transferencia', '', '15 días antes del evento')
    `;

    await sql`
      INSERT INTO activities (deal_id, client_id, quote_id, type, title, body, due_at, completed_at, created_by_user_id)
      VALUES
        (${Number(d1.id)}, ${Number(c1.id)}, ${Number(q1.id)}, 'sistema', 'Propuesta FDP-2027-0001 aprobada', 'Los novios aprobaron la propuesta y transfirieron el 30% de reserva.', NULL, now() - interval '5 days', ${adminId}),
        (${Number(d1.id)}, ${Number(c1.id)}, ${Number(q1.id)}, 'degustacion', 'Coordinar degustación de cortes y cordero', 'Agendar fecha en quincho para definir punto y selección final de guarniciones.', now() + interval '14 days', NULL, ${adminId})
    `;

    // 2. Evento Corporativo Constructora Biobío (cotizado)
    const [c2] = await sql`
      INSERT INTO clients (name, company, rut, phone, email, comuna, client_type, source, notes)
      VALUES (
        'Rodrigo Paredes (RR.HH.)',
        'Constructora Biobío SpA',
        '76.842.190-4',
        '+56 9 9234 5511',
        'rrhh@constructorabiobio.cl',
        'San Pedro de la Paz',
        'empresa',
        'referido',
        'Solicitan factura electrónica con orden de compra.'
      )
      RETURNING id
    `;

    const q2Neto = 4890000;
    const q2Iva = Math.round(q2Neto * 0.19);
    const q2Total = q2Neto + q2Iva;
    const [d2] = await sql`
      INSERT INTO deals (
        client_id, title, stage, priority, event_type, event_date, time_range,
        comuna, venue_name, work_space, pax, channel, interested_gastronomy,
        interested_extras, estimated_value_clp, next_follow_up_at, notes, created_by_user_id
      )
      VALUES (
        ${Number(c2.id)},
        'Aniversario Equipo Constructora Biobío',
        'cotizado',
        'media',
        'corporativo',
        '2027-02-12',
        '13:00 a 19:00 hrs',
        'San Pedro de la Paz',
        'Club Militar',
        'Salón / Centro de eventos',
        80,
        'directo',
        ARRAY['Piqueo Parrilla', 'Servicio de Barra'],
        ARRAY['Carpas'],
        ${q2Total},
        now() + interval '2 days',
        'Requieren factura con 19% IVA. Incluir proyector para presentación anual.',
        ${adminId}
      )
      RETURNING id
    `;

    const q2Doc = buildSeedQuote2Doc();
    const [q2] = await sql`
      INSERT INTO quotes (
        quote_number, version, client_id, deal_id, status, format,
        event_title, client_name, event_date, pax, location,
        neto_clp, iva_clp, total_clp, price_per_pax_clp, include_iva,
        meat_total_kg, total_bocados, total_staff, document_json,
        sent_at, created_by_user_id
      )
      VALUES (
        'FDP-2027-0002', 1, ${Number(c2.id)}, ${Number(d2.id)}, 'enviada', 'piqueo_parrilla',
        'Aniversario Equipo Constructora Biobío', 'Constructora Biobío SpA', '2027-02-12', 80, 'San Pedro de la Paz (Club Militar)',
        ${q2Neto}, ${q2Iva}, ${q2Total}, ${Math.round(q2Neto / 80)}, true,
        36.0, 0, 12, ${JSON.stringify(q2Doc)}::jsonb,
        now() - interval '2 days', ${adminId}
      )
      RETURNING id
    `;

    await sql`
      INSERT INTO activities (deal_id, client_id, quote_id, type, title, body, due_at, completed_at, created_by_user_id)
      VALUES
        (${Number(d2.id)}, ${Number(c2.id)}, ${Number(q2.id)}, 'correo', 'Cotización FDP-2027-0002 enviada', 'Se envió PDF con IVA incluido y arriendo Salón O''Higgins + Terraza.', NULL, now() - interval '2 days', ${adminId}),
        (${Number(d2.id)}, ${Number(c2.id)}, ${Number(q2.id)}, 'tarea', 'Hacer seguimiento con Rodrigo Paredes', 'Confirmar si gerencia aprobó presupuesto y barril de cerveza artesanal.', now() + interval '2 days', NULL, ${adminId})
    `;

    // 3. Cumpleaños 50 Años Familia Morales (nuevo_lead)
    const [c3] = await sql`
      INSERT INTO clients (name, company, phone, email, comuna, client_type, source, notes)
      VALUES (
        'Familia Morales',
        '',
        '+56 9 7650 8821',
        '',
        'Concepción',
        'particular',
        'web',
        'Interesados en cordero al palo a la vista en patio particular.'
      )
      RETURNING id
    `;

    const [d3] = await sql`
      INSERT INTO deals (
        client_id, title, stage, priority, event_type, event_date, time_range,
        comuna, venue_name, work_space, pax, channel, interested_gastronomy,
        interested_extras, estimated_value_clp, next_follow_up_at, notes, created_by_user_id
      )
      VALUES (
        ${Number(c3.id)},
        'Cumpleaños 50 Años Familia Morales',
        'nuevo_lead',
        'media',
        'cumpleanos',
        '2027-01-23',
        'Por confirmar',
        'Concepción',
        '',
        'Domicilio particular / Patio',
        45,
        'web',
        ARRAY['Cordero al palo', 'Piqueo Parrilla'],
        ARRAY['Iluminación', 'Mobiliario'],
        0,
        now() + interval '1 day',
        'Solicitud recibida desde la landing web.',
        ${adminId}
      )
      RETURNING id
    `;

    await sql`
      INSERT INTO activities (deal_id, client_id, type, title, body, due_at, created_by_user_id)
      VALUES
        (${Number(d3.id)}, ${Number(c3.id)}, 'sistema', 'Solicitud recibida desde formulario web', 'Interés en Cordero al palo y Piqueo Parrilla para 45 PAX en Concepción.', NULL, ${adminId}),
        (${Number(d3.id)}, ${Number(c3.id)}, 'tarea', 'Responder WhatsApp y enviar propuesta base', 'Preguntar dimensiones del patio y horario estimado para armar cotización.', now() + interval '1 day', ${adminId})
    `;

    console.log("Seeded 3 clients, 3 deals, 2 quotes, 3 payments, 6 activities.");
  } else {
    console.log("clients already populated; skipping sample CRM seed");
  }

  console.log("Migration complete!");
}

main().catch((err) => {
  console.error("Migration error:", err.message || err);
  process.exit(1);
});
