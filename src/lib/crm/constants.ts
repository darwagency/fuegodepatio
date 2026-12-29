export type UserRole = "admin" | "comercial" | "produccion";

export type ClientType = "novios" | "empresa" | "particular" | "productora";

export type LeadSource =
  | "web"
  | "whatsapp"
  | "instagram"
  | "matrimonios_cl"
  | "referido"
  | "otro";

export type DealStage =
  | "nuevo_lead"
  | "contactado"
  | "cotizado"
  | "negociacion"
  | "reservado"
  | "en_produccion"
  | "completado"
  | "perdido";

export type DealPriority = "baja" | "media" | "alta";

export type CrmQuoteStatus =
  | "borrador"
  | "enviada"
  | "aprobada"
  | "rechazada"
  | "vencida";

export type PaymentStatus = "pendiente" | "pagado" | "vencido" | "anulado";

export type PaymentMethod =
  | "transferencia"
  | "efectivo"
  | "tarjeta"
  | "cheque"
  | "otro";

export type ActivityType =
  | "nota"
  | "llamada"
  | "whatsapp"
  | "correo"
  | "reunion"
  | "degustacion"
  | "tarea"
  | "sistema";

export interface StageDefinition {
  id: DealStage;
  label: string;
  shortLabel: string;
  description: string;
  dotColor: string;
  badgeClass: string;
  pillClass: string;
  active: boolean;
}

export const DEAL_STAGES: StageDefinition[] = [
  {
    id: "nuevo_lead",
    label: "Nuevo Lead",
    shortLabel: "Nuevo",
    description: "Solicitud recién ingresada por web o contacto inicial.",
    dotColor: "#D97706",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
    pillClass: "bg-amber-50 text-amber-900 border-amber-300",
    active: true,
  },
  {
    id: "contactado",
    label: "Contactado",
    shortLabel: "Contacto",
    description: "Conversación iniciada; levantando detalles del evento.",
    dotColor: "#0284C7",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-200",
    pillClass: "bg-sky-50 text-sky-900 border-sky-300",
    active: true,
  },
  {
    id: "cotizado",
    label: "Cotizado",
    shortLabel: "Cotizado",
    description: "Propuesta enviada al cliente esperando feedback.",
    dotColor: "#BE9B5B",
    badgeClass: "bg-[#F4E7C5] text-[#2D2017] border-[#DEAA4F]/60",
    pillClass: "bg-[#FAF3E0] text-[#2D2017] border-[#BE9B5B]/60",
    active: true,
  },
  {
    id: "negociacion",
    label: "Negociación",
    shortLabel: "Negociación",
    description: "Ajustando menú, PAX, adicionales o condiciones.",
    dotColor: "#EA580C",
    badgeClass: "bg-orange-100 text-orange-900 border-orange-200",
    pillClass: "bg-orange-50 text-orange-900 border-orange-300",
    active: true,
  },
  {
    id: "reservado",
    label: "Reservado",
    shortLabel: "Reservado",
    description: "Fecha confirmada con propuesta aprobada / abono.",
    dotColor: "#059669",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200",
    pillClass: "bg-emerald-50 text-emerald-900 border-emerald-300",
    active: true,
  },
  {
    id: "en_produccion",
    label: "En Producción",
    shortLabel: "Producción",
    description: "Logística, compras, brasas y equipo en preparación.",
    dotColor: "#0D9488",
    badgeClass: "bg-teal-100 text-teal-900 border-teal-200",
    pillClass: "bg-teal-50 text-teal-900 border-teal-300",
    active: true,
  },
  {
    id: "completado",
    label: "Completado",
    shortLabel: "Completado",
    description: "Evento realizado y cerrado exitosamente.",
    dotColor: "#2D2017",
    badgeClass: "bg-[#2D2017] text-[#FAF3E0] border-[#2D2017]",
    pillClass: "bg-stone-200 text-stone-900 border-stone-300",
    active: false,
  },
  {
    id: "perdido",
    label: "Perdido",
    shortLabel: "Perdido",
    description: "Oportunidad descartada o sin disponibilidad.",
    dotColor: "#991B1B",
    badgeClass: "bg-red-100 text-red-900 border-red-200",
    pillClass: "bg-red-50 text-red-800 border-red-200",
    active: false,
  },
];

export const DEAL_STAGE_MAP = new Map<DealStage, StageDefinition>(
  DEAL_STAGES.map((s) => [s.id, s])
);

export const ACTIVE_STAGES: DealStage[] = [
  "nuevo_lead",
  "contactado",
  "cotizado",
  "negociacion",
  "reservado",
  "en_produccion",
];

export const CONFIRMED_STAGES: DealStage[] = [
  "reservado",
  "en_produccion",
  "completado",
];

export const PRIORITY_OPTIONS: Array<{
  id: DealPriority;
  label: string;
  badgeClass: string;
}> = [
  { id: "baja", label: "Baja", badgeClass: "bg-stone-100 text-stone-700" },
  { id: "media", label: "Media", badgeClass: "bg-amber-50 text-amber-800" },
  { id: "alta", label: "Alta", badgeClass: "bg-red-100 text-red-800" },
];

export const CLIENT_TYPES: Array<{ id: ClientType; label: string }> = [
  { id: "novios", label: "Novios / Matrimonio" },
  { id: "empresa", label: "Empresa / Sindicato" },
  { id: "particular", label: "Particular" },
  { id: "productora", label: "Productora / Planner" },
];

export const CLIENT_TYPE_MAP = new Map(CLIENT_TYPES.map((c) => [c.id, c.label]));

export const LEAD_SOURCES: Array<{ id: LeadSource; label: string }> = [
  { id: "web", label: "Formulario Web" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "instagram", label: "Instagram" },
  { id: "matrimonios_cl", label: "Matrimonios.cl" },
  { id: "referido", label: "Referido" },
  { id: "otro", label: "Otro" },
];

export const LEAD_SOURCE_MAP = new Map(LEAD_SOURCES.map((s) => [s.id, s.label]));

export const EVENT_TYPE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: "matrimonio", label: "Matrimonio" },
  { id: "corporativo", label: "Evento de Empresa" },
  { id: "celebracion", label: "Celebración Particular" },
  { id: "cumpleanos", label: "Cumpleaños" },
  { id: "otro", label: "Otro" },
];

export const EVENT_TYPE_LABEL_MAP = new Map(
  EVENT_TYPE_OPTIONS.map((t) => [t.id, t.label])
);

export const QUOTE_STATUSES: Array<{
  id: CrmQuoteStatus;
  label: string;
  badgeClass: string;
}> = [
  {
    id: "borrador",
    label: "Borrador",
    badgeClass: "bg-stone-100 text-stone-800 border-stone-200",
  },
  {
    id: "enviada",
    label: "Enviada",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-200",
  },
  {
    id: "aprobada",
    label: "Aprobada",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  {
    id: "rechazada",
    label: "Rechazada",
    badgeClass: "bg-red-100 text-red-900 border-red-200",
  },
  {
    id: "vencida",
    label: "Vencida",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
  },
];

export const QUOTE_STATUS_MAP = new Map(QUOTE_STATUSES.map((s) => [s.id, s]));

export const PAYMENT_STATUSES: Array<{
  id: PaymentStatus;
  label: string;
  badgeClass: string;
}> = [
  {
    id: "pendiente",
    label: "Pendiente",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
  },
  {
    id: "pagado",
    label: "Pagado",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  {
    id: "vencido",
    label: "Vencido",
    badgeClass: "bg-red-100 text-red-900 border-red-200",
  },
  {
    id: "anulado",
    label: "Anulado",
    badgeClass: "bg-stone-100 text-stone-600 border-stone-200",
  },
];

export const PAYMENT_STATUS_MAP = new Map(
  PAYMENT_STATUSES.map((s) => [s.id, s])
);

export const PAYMENT_METHODS: Array<{ id: PaymentMethod; label: string }> = [
  { id: "transferencia", label: "Transferencia" },
  { id: "efectivo", label: "Efectivo" },
  { id: "tarjeta", label: "Tarjeta / Webpay" },
  { id: "cheque", label: "Cheque" },
  { id: "otro", label: "Otro" },
];

export const PAYMENT_METHOD_MAP = new Map(
  PAYMENT_METHODS.map((m) => [m.id, m.label])
);

export const ACTIVITY_TYPES: Array<{
  id: ActivityType;
  label: string;
  badgeClass: string;
}> = [
  { id: "nota", label: "Nota", badgeClass: "bg-stone-100 text-stone-800" },
  { id: "llamada", label: "Llamada", badgeClass: "bg-sky-100 text-sky-900" },
  { id: "whatsapp", label: "WhatsApp", badgeClass: "bg-emerald-100 text-emerald-900" },
  { id: "correo", label: "Correo", badgeClass: "bg-amber-100 text-amber-900" },
  { id: "reunion", label: "Reunión", badgeClass: "bg-orange-100 text-orange-900" },
  { id: "degustacion", label: "Degustación", badgeClass: "bg-[#F4E7C5] text-[#2D2017]" },
  { id: "tarea", label: "Tarea", badgeClass: "bg-rose-100 text-rose-900" },
  { id: "sistema", label: "Sistema", badgeClass: "bg-stone-100 text-stone-500" },
];

export const ACTIVITY_TYPE_MAP = new Map(
  ACTIVITY_TYPES.map((a) => [a.id, a])
);

export const USER_ROLES: Array<{ id: UserRole; label: string }> = [
  { id: "admin", label: "Administrador" },
  { id: "comercial", label: "Comercial" },
  { id: "produccion", label: "Producción" },
];

export const FORMAT_LABEL_MAP = new Map<string, string>([
  ["libre", "Libre / A medida"],
  ["piqueo_parrilla", "Piqueo Parrilla"],
  ["buffet_asador", "Buffet del Asador"],
  ["coctel_malon", "Cóctel Malón"],
]);

export function formatClp(value: number | string | null | undefined): string {
  const numeric = typeof value === "string" ? Number(value) : value ?? 0;
  const num = Math.round(Number.isFinite(numeric) ? numeric : 0);
  const formatted = new Intl.NumberFormat("es-CL", {
    maximumFractionDigits: 0,
  }).format(Math.abs(num));
  return num < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function normalizeClPhone(raw: string): string {
  const digits = (raw || "").replace(/\D+/g, "");
  if (!digits) return "";
  if (digits.startsWith("56") && digits.length >= 11) return digits;
  if (digits.length === 9 && digits.startsWith("9")) return `56${digits}`;
  if (digits.length === 8) return `569${digits}`;
  return digits;
}

export function buildDirectWhatsAppUrl(phone: string, text?: string): string {
  const normalized = normalizeClPhone(phone);
  if (!normalized) return "";
  const base = `https://api.whatsapp.com/send?phone=${normalized}`;
  return text ? `${base}&text=${encodeURIComponent(text)}` : base;
}

export function formatShortDateEs(isoDate: string | null | undefined): string {
  if (!isoDate) return "Por definir";
  const match = String(isoDate).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(match)) return match;
  const [y, m, d] = match.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return match;
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export function formatRelativeDateTimeEs(iso: string | null | undefined): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return String(iso);
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Santiago",
  }).format(dt);
}

export function mapLandingEventTypeToSlug(raw: string): string {
  const lower = (raw || "").toLowerCase();
  if (lower.includes("matrimon")) return "matrimonio";
  if (lower.includes("empresa") || lower.includes("corporat")) return "corporativo";
  if (lower.includes("cumple")) return "cumpleanos";
  if (lower.includes("celebraci") || lower.includes("particular")) return "celebracion";
  return "otro";
}

export function getDealEventTypeLabel(eventType: string, custom?: string | null): string {
  if (eventType === "otro" && custom?.trim()) {
    return `Otro (${custom.trim()})`;
  }
  return EVENT_TYPE_LABEL_MAP.get(eventType) || eventType || "Evento";
}

export function getLeadSourceLabel(source: string): string {
  return LEAD_SOURCE_MAP.get(source as LeadSource) || source;
}

export function getClientTypeLabel(clientType: string): string {
  return CLIENT_TYPE_MAP.get(clientType as ClientType) || clientType;
}

export function isValidId(raw: string): number | null {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

export type CrmModuleKey =
  | "pipeline"
  | "calendario"
  | "clientes"
  | "cotizador"
  | "cotizaciones"
  | "pagos";

export type EnabledModules = Record<CrmModuleKey, boolean>;

export const DEFAULT_ENABLED_MODULES: EnabledModules = {
  pipeline: true,
  calendario: true,
  clientes: true,
  cotizador: true,
  cotizaciones: true,
  pagos: true,
};

export const CRM_MODULE_DEFINITIONS: Array<{
  key: CrmModuleKey;
  label: string;
  description: string;
  group: "operacion" | "comercial";
}> = [
  {
    key: "pipeline",
    label: "Pipeline",
    description: "Tablero Kanban y tabla de eventos por etapa comercial.",
    group: "operacion",
  },
  {
    key: "calendario",
    label: "Calendario",
    description: "Agenda mensual con alertas de fechas ocupadas y logística.",
    group: "operacion",
  },
  {
    key: "clientes",
    label: "Clientes",
    description: "Directorio de novios, empresas y particulares con historial.",
    group: "comercial",
  },
  {
    key: "cotizador",
    label: "Cotizador",
    description: "Constructor dinámico con vista previa PDF en tiempo real.",
    group: "comercial",
  },
  {
    key: "cotizaciones",
    label: "Cotizaciones",
    description: "Archivo histórico de propuestas, versiones y descargas PDF.",
    group: "comercial",
  },
  {
    key: "pagos",
    label: "Pagos",
    description: "Control de cuotas 30/30/40, abonos recibidos y vencidos.",
    group: "comercial",
  },
];

export function normalizeEnabledModules(raw: unknown): EnabledModules {
  const src =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  return {
    pipeline: src.pipeline !== false,
    calendario: src.calendario !== false,
    clientes: src.clientes !== false,
    cotizador: src.cotizador !== false,
    cotizaciones: src.cotizaciones !== false,
    pagos: src.pagos !== false,
  };
}

