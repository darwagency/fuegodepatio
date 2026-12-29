import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { QuoteDocumentV1 } from "@/lib/cotizador/types";

export const crmUsers = pgTable("crm_users", {
  id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull().default("comercial"), // 'admin' | 'comercial' | 'produccion'
  passwordHash: text("password_hash").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const crmSessions = pgTable(
  "crm_sessions",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => crmUsers.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("crm_sessions_user_id_idx").on(table.userId),
    index("crm_sessions_expires_at_idx").on(table.expiresAt),
  ]
);

export const crmSettings = pgTable("crm_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const clients = pgTable(
  "clients",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    name: text("name").notNull(),
    company: text("company").notNull().default(""),
    rut: text("rut").notNull().default(""),
    phone: text("phone").notNull().default(""),
    email: text("email").notNull().default(""),
    comuna: text("comuna").notNull().default(""),
    clientType: text("client_type").notNull().default("particular"), // 'novios' | 'empresa' | 'particular' | 'productora'
    source: text("source").notNull().default("web"), // 'web' | 'whatsapp' | 'instagram' | 'matrimonios_cl' | 'referido' | 'otro'
    notes: text("notes").notNull().default(""),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("clients_phone_idx").on(table.phone),
    index("clients_email_idx").on(table.email),
    index("clients_created_at_idx").on(table.createdAt),
  ]
);

export const deals = pgTable(
  "deals",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    clientId: bigint("client_id", { mode: "number" })
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    stage: text("stage").notNull().default("nuevo_lead"), // 'nuevo_lead' | 'contactado' | 'cotizado' | 'negociacion' | 'reservado' | 'en_produccion' | 'completado' | 'perdido'
    priority: text("priority").notNull().default("media"), // 'baja' | 'media' | 'alta'
    eventType: text("event_type").notNull().default("otro"),
    eventTypeCustom: text("event_type_custom").notNull().default(""),
    eventDate: date("event_date"),
    timeRange: text("time_range").notNull().default(""),
    comuna: text("comuna").notNull().default(""),
    venueName: text("venue_name").notNull().default(""),
    workSpace: text("work_space").notNull().default(""),
    pax: integer("pax").notNull().default(50),
    channel: text("channel").notNull().default("directo"),
    interestedGastronomy: text("interested_gastronomy").array().notNull().default([]),
    interestedExtras: text("interested_extras").array().notNull().default([]),
    estimatedValueClp: bigint("estimated_value_clp", { mode: "number" }).notNull().default(0),
    nextFollowUpAt: timestamp("next_follow_up_at", { withTimezone: true }),
    lostReason: text("lost_reason").notNull().default(""),
    notes: text("notes").notNull().default(""),
    isDemo: boolean("is_demo").notNull().default(false),
    createdByUserId: bigint("created_by_user_id", { mode: "number" }).references(
      () => crmUsers.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("deals_client_id_idx").on(table.clientId),
    index("deals_created_by_user_id_idx").on(table.createdByUserId),
    index("deals_stage_event_date_idx").on(table.stage, table.eventDate),
  ]
);

export const quotes = pgTable(
  "quotes",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    quoteNumber: text("quote_number").notNull().unique(),
    version: integer("version").notNull().default(1),
    clientId: bigint("client_id", { mode: "number" }).references(() => clients.id, {
      onDelete: "set null",
    }),
    dealId: bigint("deal_id", { mode: "number" }).references(() => deals.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull().default("borrador"), // 'borrador' | 'enviada' | 'aprobada' | 'rechazada' | 'vencida'
    format: text("format").notNull().default("libre"),
    eventTitle: text("event_title").notNull().default(""),
    clientName: text("client_name").notNull().default(""),
    eventDate: date("event_date"),
    pax: integer("pax").notNull().default(50),
    location: text("location").notNull().default(""),
    netoClp: bigint("neto_clp", { mode: "number" }).notNull().default(0),
    ivaClp: bigint("iva_clp", { mode: "number" }).notNull().default(0),
    totalClp: bigint("total_clp", { mode: "number" }).notNull().default(0),
    pricePerPaxClp: bigint("price_per_pax_clp", { mode: "number" }).notNull().default(0),
    includeIva: boolean("include_iva").notNull().default(false),
    meatTotalKg: numeric("meat_total_kg", { precision: 8, scale: 2 }).notNull().default("0"),
    totalBocados: integer("total_bocados").notNull().default(0),
    totalStaff: integer("total_staff").notNull().default(0),
    documentJson: jsonb("document_json").$type<QuoteDocumentV1>().notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    isDemo: boolean("is_demo").notNull().default(false),
    createdByUserId: bigint("created_by_user_id", { mode: "number" }).references(
      () => crmUsers.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("quotes_client_id_idx").on(table.clientId),
    index("quotes_deal_id_idx").on(table.dealId),
    index("quotes_created_by_user_id_idx").on(table.createdByUserId),
    index("quotes_status_updated_at_idx").on(table.status, table.updatedAt),
  ]
);

export const payments = pgTable(
  "payments",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    dealId: bigint("deal_id", { mode: "number" })
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    quoteId: bigint("quote_id", { mode: "number" }).references(() => quotes.id, {
      onDelete: "set null",
    }),
    label: text("label").notNull(),
    percentage: numeric("percentage", { precision: 5, scale: 2 }),
    amountClp: bigint("amount_clp", { mode: "number" }).notNull(),
    dueDate: date("due_date"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    status: text("status").notNull().default("pendiente"), // 'pendiente' | 'pagado' | 'vencido' | 'anulado'
    paymentMethod: text("payment_method").notNull().default("transferencia"), // 'transferencia' | 'efectivo' | 'tarjeta' | 'cheque' | 'otro'
    reference: text("reference").notNull().default(""),
    notes: text("notes").notNull().default(""),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("payments_deal_id_idx").on(table.dealId),
    index("payments_quote_id_idx").on(table.quoteId),
    index("payments_status_due_date_idx").on(table.status, table.dueDate),
  ]
);

export const activities = pgTable(
  "activities",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    dealId: bigint("deal_id", { mode: "number" })
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    clientId: bigint("client_id", { mode: "number" })
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    quoteId: bigint("quote_id", { mode: "number" }).references(() => quotes.id, {
      onDelete: "set null",
    }),
    type: text("type").notNull().default("nota"), // 'nota' | 'llamada' | 'whatsapp' | 'correo' | 'reunion' | 'degustacion' | 'tarea' | 'sistema'
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    dueAt: timestamp("due_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    isDemo: boolean("is_demo").notNull().default(false),
    createdByUserId: bigint("created_by_user_id", { mode: "number" }).references(
      () => crmUsers.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("activities_deal_id_created_at_idx").on(table.dealId, table.createdAt),
    index("activities_client_id_created_at_idx").on(table.clientId, table.createdAt),
    index("activities_quote_id_idx").on(table.quoteId),
    index("activities_created_by_user_id_idx").on(table.createdByUserId),
  ]
);
