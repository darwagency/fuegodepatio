import type {
  ActivityType,
  ClientType,
  CrmQuoteStatus,
  DealPriority,
  DealStage,
  LeadSource,
  PaymentMethod,
  PaymentStatus,
} from "./constants";
import type {
  CrmActivityRow,
  CrmClientRow,
  CrmDealRow,
  CrmPaymentRow,
  CrmQuoteRow,
} from "@/components/crm/types";

type Row = Record<string, unknown>;

function toNum(v: unknown, fallback = 0): number {
  if (v === null || v === undefined || v === "") return fallback;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function toIso(v: unknown): string {
  if (!v) return "";
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

function toIsoOrNull(v: unknown): string | null {
  if (!v) return null;
  if (v instanceof Date) return v.toISOString();
  return String(v);
}

function toDateOrNull(v: unknown): string | null {
  if (!v) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v);
  return s ? s.slice(0, 10) : null;
}

function toStrArr(v: unknown): string[] {
  return Array.isArray(v) ? v.map(String) : [];
}

export function mapClientRow(r: Row): CrmClientRow {
  return {
    id: toNum(r.id),
    name: String(r.name ?? ""),
    company: String(r.company ?? ""),
    rut: String(r.rut ?? ""),
    phone: String(r.phone ?? ""),
    email: String(r.email ?? ""),
    comuna: String(r.comuna ?? ""),
    clientType: String(r.client_type ?? "particular") as ClientType,
    source: String(r.source ?? "web") as LeadSource,
    notes: String(r.notes ?? ""),
    isDemo: Boolean(r.is_demo),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
    dealsCount: toNum(r.deals_count),
    quotesCount: toNum(r.quotes_count),
    totalValueClp: toNum(r.total_value_clp),
    collectedClp: toNum(r.collected_clp),
  };
}

export function mapDealRow(r: Row): CrmDealRow {
  return {
    id: toNum(r.id),
    clientId: toNum(r.client_id),
    clientName: String(r.client_name ?? ""),
    clientCompany: String(r.client_company ?? ""),
    clientPhone: String(r.client_phone ?? ""),
    clientEmail: String(r.client_email ?? ""),
    title: String(r.title ?? ""),
    stage: String(r.stage ?? "nuevo_lead") as DealStage,
    priority: String(r.priority ?? "media") as DealPriority,
    eventType: String(r.event_type ?? "otro"),
    eventTypeCustom: String(r.event_type_custom ?? ""),
    eventDate: toDateOrNull(r.event_date),
    timeRange: String(r.time_range ?? ""),
    comuna: String(r.comuna ?? ""),
    venueName: String(r.venue_name ?? ""),
    workSpace: String(r.work_space ?? ""),
    pax: toNum(r.pax, 50),
    channel: String(r.channel ?? "directo"),
    interestedGastronomy: toStrArr(r.interested_gastronomy),
    interestedExtras: toStrArr(r.interested_extras),
    estimatedValueClp: toNum(r.estimated_value_clp),
    nextFollowUpAt: toIsoOrNull(r.next_follow_up_at),
    lostReason: String(r.lost_reason ?? ""),
    notes: String(r.notes ?? ""),
    isDemo: Boolean(r.is_demo),
    quotesCount: toNum(r.quotes_count),
    latestQuoteId: r.latest_quote_id ? toNum(r.latest_quote_id) : null,
    latestQuoteNumber: r.latest_quote_number ? String(r.latest_quote_number) : null,
    latestQuoteStatus: r.latest_quote_status
      ? (String(r.latest_quote_status) as CrmQuoteStatus)
      : null,
    latestQuoteTotalClp: toNum(r.latest_quote_total_clp),
    meatTotalKg: toNum(r.meat_total_kg),
    totalBocados: toNum(r.total_bocados),
    totalStaff: toNum(r.total_staff),
    paidClp: toNum(r.paid_clp),
    scheduledPaymentsClp: toNum(r.scheduled_payments_clp),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  };
}

export function mapQuoteRow(r: Row, includeDoc = false): CrmQuoteRow {
  const row: CrmQuoteRow = {
    id: toNum(r.id),
    quoteNumber: String(r.quote_number ?? ""),
    version: toNum(r.version, 1),
    clientId: r.client_id ? toNum(r.client_id) : null,
    dealId: r.deal_id ? toNum(r.deal_id) : null,
    dealTitle: r.deal_title ? String(r.deal_title) : null,
    dealStage: r.deal_stage ? (String(r.deal_stage) as DealStage) : null,
    status: String(r.status ?? "borrador") as CrmQuoteStatus,
    format: String(r.format ?? "libre"),
    eventTitle: String(r.event_title ?? ""),
    clientName: String(r.client_name ?? ""),
    eventDate: toDateOrNull(r.event_date),
    pax: toNum(r.pax, 50),
    location: String(r.location ?? ""),
    netoClp: toNum(r.neto_clp),
    ivaClp: toNum(r.iva_clp),
    totalClp: toNum(r.total_clp),
    pricePerPaxClp: toNum(r.price_per_pax_clp),
    includeIva: Boolean(r.include_iva),
    meatTotalKg: toNum(r.meat_total_kg),
    totalBocados: toNum(r.total_bocados),
    totalStaff: toNum(r.total_staff),
    isDemo: Boolean(r.is_demo),
    sentAt: toIsoOrNull(r.sent_at),
    approvedAt: toIsoOrNull(r.approved_at),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  };
  if (includeDoc && r.document_json) {
    row.documentJson = r.document_json as CrmQuoteRow["documentJson"];
  }
  return row;
}

export function mapPaymentRow(r: Row): CrmPaymentRow {
  return {
    id: toNum(r.id),
    dealId: toNum(r.deal_id),
    dealTitle: String(r.deal_title ?? ""),
    eventDate: toDateOrNull(r.event_date),
    clientId: toNum(r.client_id),
    clientName: String(r.client_name ?? ""),
    clientPhone: String(r.client_phone ?? ""),
    quoteId: r.quote_id ? toNum(r.quote_id) : null,
    quoteNumber: r.quote_number ? String(r.quote_number) : null,
    label: String(r.label ?? ""),
    percentage:
      r.percentage !== null && r.percentage !== undefined ? toNum(r.percentage) : null,
    amountClp: toNum(r.amount_clp),
    dueDate: toDateOrNull(r.due_date),
    paidAt: toIsoOrNull(r.paid_at),
    status: String(r.status ?? "pendiente") as PaymentStatus,
    paymentMethod: String(r.payment_method ?? "transferencia") as PaymentMethod,
    reference: String(r.reference ?? ""),
    notes: String(r.notes ?? ""),
    isDemo: Boolean(r.is_demo),
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  };
}

export function mapActivityRow(r: Row): CrmActivityRow {
  return {
    id: toNum(r.id),
    dealId: toNum(r.deal_id),
    dealTitle: r.deal_title ? String(r.deal_title) : undefined,
    clientId: toNum(r.client_id),
    clientName: r.client_name ? String(r.client_name) : undefined,
    quoteId: r.quote_id ? toNum(r.quote_id) : null,
    type: String(r.type ?? "nota") as ActivityType,
    title: String(r.title ?? ""),
    body: String(r.body ?? ""),
    dueAt: toIsoOrNull(r.due_at),
    completedAt: toIsoOrNull(r.completed_at),
    isDemo: Boolean(r.is_demo),
    createdByName: r.created_by_name ? String(r.created_by_name) : null,
    createdAt: toIso(r.created_at),
  };
}
