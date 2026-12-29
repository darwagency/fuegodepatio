export type QuoteFormat =
  | "libre"
  | "piqueo_parrilla"
  | "buffet_asador"
  | "coctel_malon";

export type EventType =
  | "matrimonio"
  | "cumpleanos"
  | "corporativo"
  | "celebracion"
  | "otro";

export type SalesChannel = "directo" | "matrimonios_cl";

export type DrinksMode = "cliente" | "solo_servicio" | "barra_completa";

export type TablewareMode = "desechables" | "vajilla_completa";

export type TravelZone =
  | "gran_concepcion"
  | "alrededores"
  | "otra_region"
  | "personalizado";

export type QuoteStatus = "borrador" | "enviada" | "aprobada";

export type QuoteLineCategory =
  | "gastronomia"
  | "bebestibles"
  | "montaje"
  | "adicionales"
  | "venue"
  | "logistica"
  | "otros";

export type CustomItemBillingMode = "fixed" | "per_pax" | "percent";

export type PdfDisplayMode =
  | "detallado"
  | "resumen_categoria"
  | "paquete_cerrado";

export interface CustomField {
  id: string;
  label: string;
  value: string;
  showInPdf: boolean;
}

export interface CustomSection {
  id: string;
  title: string;
  content: string;
  showInPdf: boolean;
}

export interface ScopeCustomization {
  mode: "auto_plus_custom" | "custom_only";
  customIncluded: string[];
  customNotIncluded: string[];
}

export interface PdfOptions {
  headerLabel: string;
  pricingDisplay: PdfDisplayMode;
  showUnitPrices: boolean;
  showTerms: boolean;
}

export type ScaleTier = {
  minPax: number;
  maxPax: number;
  factor: number;
  label: string;
};

export interface PricingConfig {
  basePricePerPax: Record<QuoteFormat, number>;
  scaleTiers: ScaleTier[];
  scaleOverride: number | null;
  bocadoUnitPrice: number;
  mediterraneaPerPax: number;
  corderoUnitPrice: number;
  postresPerPax: number;
  cafePerPax: number;
  mocktailsPerPax: number;
  aperitivoBarraPerPax: number;
  barraSoloServicioFixed: number;
  trasnochePerPax: number;
  vajillaCompletaPerPax: number;
  mobiliarioComedorPerPax: number;
}

export interface QuoteMeta {
  quoteId: string;
  version: number;
  status: QuoteStatus;
  templateName?: string;
}

export interface QuoteEvent {
  clientName: string;
  eventTitle: string;
  eventType: EventType;
  eventTypeCustom: string;
  date: string;
  timeRange: string;
  location: string;
  workSpace: string;
  pax: number;
  contactPhone: string;
  contactEmail: string;
  channel: SalesChannel;
  season: string;
  notes: string;
  customFields: CustomField[];
}

export interface QuoteCocktailConfig {
  enabled: boolean;
  mode: "per_pax" | "fixed_total";
  bocadosPerPax: number;
  fixedTotalBocados: number;
  selectedItems: string[];
  customItems: string[];
}

export interface QuoteDessertsConfig {
  enabled: boolean;
  unitsPerPax: number;
  selectedItems: string[];
}

export interface QuoteDrinksConfig {
  mode: DrinksMode;
  mocktails: boolean;
  selectedSpirits: string[];
  notes: string;
}

export interface QuoteTrasnocheConfig {
  enabled: boolean;
  items: string[];
}

export interface QuoteMenuConfig {
  meatGramsPerPax: number;
  meatFixedTotalKg: number | null;
  selectedCuts: string[];
  corderoCount: number;
  cocktail: QuoteCocktailConfig;
  mediterranea: boolean;
  hotSides: string[];
  coldSides: string[];
  mesonCampestre: boolean;
  desserts: QuoteDessertsConfig;
  coffeeStation: boolean;
  drinks: QuoteDrinksConfig;
  trasnoche: QuoteTrasnocheConfig;
  tableware: TablewareMode;
  diningFurniture: boolean;
}

export interface QuoteStaffing {
  autoCalculate: boolean;
  chefAsador: number;
  cocineros: number;
  copero: number;
  garzones: number;
  barman: number;
  ayudanteBarman: number;
  encargadoSalon: number;
}

export interface QuoteExtraSelection {
  id: string;
  qty: number;
  customUnitPrice?: number;
}

export interface QuoteCustomItem {
  id: string;
  name: string;
  detail?: string;
  category: QuoteLineCategory;
  billingMode: CustomItemBillingMode;
  qty: number;
  unitLabel?: string;
  /** CLP for fixed/per_pax; percentage (e.g. 10 = 10%) for percent */
  unitPrice: number;
  enabled: boolean;
}

export interface QuoteVenueSelection {
  venueId: string;
  optionId: string;
  customPrice: number | null;
}

export interface QuoteLogisticsConfig {
  travelZone: TravelZone;
  travelFee: number;
  travelNotes: string;
}

export interface QuoteCommercialConfig {
  matrimoniosClDiscount: boolean;
  extraDiscountType: "fixed" | "percent";
  extraDiscountValue: number;
  manualAdjustment: number;
  manualAdjustmentReason: string;
  includeIva: boolean;
  validityDays: number;
  paymentSchedule: [number, number, number];
  customTermsNotes: string;
  disabledStandardTerms: number[];
  customClauses: string[];
  pdfOptions: PdfOptions;
}

export interface QuoteSnapshot {
  neto: number;
  iva: number;
  total: number;
  pricePerPax: number;
  meatTotalKg: number;
  totalBocados: number;
}

export interface QuoteDocumentV1 {
  schemaVersion: "1.1.0";
  app: "fuego-de-patio-cotizador";
  updatedAt: string;
  meta: QuoteMeta;
  event: QuoteEvent;
  format: QuoteFormat;
  pricing: PricingConfig;
  menu: QuoteMenuConfig;
  staffing: QuoteStaffing;
  extras: QuoteExtraSelection[];
  customItems: QuoteCustomItem[];
  customSections: CustomSection[];
  scope: ScopeCustomization;
  venue: QuoteVenueSelection;
  logistics: QuoteLogisticsConfig;
  commercial: QuoteCommercialConfig;
  snapshot?: QuoteSnapshot;
}

export interface QuoteLineItem {
  id: string;
  category: QuoteLineCategory;
  label: string;
  detail: string;
  qty: number;
  unitLabel: string;
  unitPrice: number;
  subtotal: number;
}

export interface PaymentInstallment {
  index: number;
  label: string;
  percentage: number;
  amount: number;
  dueLabel: string;
  dueDate: string | null;
}

export interface VenuePriceResult {
  price: number;
  label: string;
  note: string;
  warning?: string;
}

export interface QuoteBreakdown {
  lines: QuoteLineItem[];
  categoryTotals: Record<QuoteLineCategory, number>;
  scaleFactor: number;
  scaleLabel: string;
  subtotalBeforeDiscounts: number;
  matrimoniosClDiscountAmount: number;
  extraDiscountAmount: number;
  manualAdjustment: number;
  neto: number;
  iva: number;
  total: number;
  pricePerPax: number;
  totalPerPax: number;
  meatTotalKg: number;
  corderoTotalKg: number;
  totalBocados: number;
  staffing: Omit<QuoteStaffing, "autoCalculate">;
  totalStaff: number;
  installments: PaymentInstallment[];
  includedList: string[];
  notIncludedList: string[];
  warnings: string[];
  venueResult: VenuePriceResult;
}

export interface CocktailItem {
  id: string;
  categoryId: string;
  name: string;
}

export interface CocktailCategory {
  id: string;
  label: string;
  items: CocktailItem[];
}

export type ExtraGroupId =
  | "barra"
  | "ceremonia_lounge"
  | "infraestructura"
  | "personal_apoyo"
  | "entretencion_audio";

export interface ExtraCatalogItem {
  id: string;
  group: ExtraGroupId;
  name: string;
  detail: string;
  unitPrice: number;
  unitLabel: string;
}

export interface VenueOption {
  id: string;
  label: string;
  description?: string;
}

export interface VenueCatalogItem {
  id: string;
  name: string;
  location: string;
  description: string;
  maxPax?: number;
  options: VenueOption[];
}

export interface QuotePreset {
  id: string;
  name: string;
  tag: string;
  description: string;
  referenceLabel: string;
  build: () => QuoteDocumentV1;
}
