import { calculateQuote } from "./calculator";
import {
  APP_ID,
  clonePricing,
  createBlankQuote,
  DEFAULT_PDF_OPTIONS,
  EXTRAS_MAP,
  QUOTE_PRESETS,
  SCHEMA_VERSION,
  VENUES_CATALOG,
} from "./catalog";
import type {
  CustomField,
  CustomItemBillingMode,
  CustomSection,
  DrinksMode,
  EventType,
  PdfDisplayMode,
  PricingConfig,
  QuoteBreakdown,
  QuoteDocumentV1,
  QuoteFormat,
  QuoteLineCategory,
  QuoteStatus,
  SalesChannel,
  TablewareMode,
  TravelZone,
} from "./types";

const VALID_FORMATS: QuoteFormat[] = [
  "libre",
  "piqueo_parrilla",
  "buffet_asador",
  "coctel_malon",
];
const VALID_EVENT_TYPES: EventType[] = [
  "matrimonio",
  "cumpleanos",
  "corporativo",
  "celebracion",
  "otro",
];
const VALID_CHANNELS: SalesChannel[] = ["directo", "matrimonios_cl"];
const VALID_DRINKS: DrinksMode[] = ["cliente", "solo_servicio", "barra_completa"];
const VALID_TABLEWARE: TablewareMode[] = ["desechables", "vajilla_completa"];
const VALID_ZONES: TravelZone[] = [
  "gran_concepcion",
  "alrededores",
  "otra_region",
  "personalizado",
];
const VALID_STATUS: QuoteStatus[] = ["borrador", "enviada", "aprobada"];
const VALID_CATEGORIES: QuoteLineCategory[] = [
  "gastronomia",
  "bebestibles",
  "montaje",
  "adicionales",
  "venue",
  "logistica",
  "otros",
];
const VALID_BILLING_MODES: CustomItemBillingMode[] = [
  "fixed",
  "per_pax",
  "percent",
];
const VALID_PDF_MODES: PdfDisplayMode[] = [
  "detallado",
  "resumen_categoria",
  "paquete_cerrado",
];

export function formatClp(value: number): string {
  const num = Math.round(Number.isFinite(value) ? value : 0);
  const formatted = new Intl.NumberFormat("es-CL", {
    maximumFractionDigits: 0,
  }).format(Math.abs(num));
  return num < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function formatDateEs(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || "Por confirmar";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return dateStr;
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

const EVENT_TYPE_LABELS: Record<EventType, string> = {
  matrimonio: "Matrimonio",
  cumpleanos: "Cumpleaños",
  corporativo: "Corporativo / Sindicato",
  celebracion: "Celebración Familiar",
  otro: "Otro",
};

export function getEventTypeLabel(
  event: Pick<QuoteDocumentV1["event"], "eventType" | "eventTypeCustom">
): string {
  if (event.eventType === "otro") {
    const custom = (event.eventTypeCustom || "").trim();
    return custom ? `Otro (${custom})` : "Otro";
  }
  return EVENT_TYPE_LABELS[event.eventType] ?? event.eventType;
}

export function createDefaultQuote(presetId?: string): QuoteDocumentV1 {
  if (!presetId || presetId === "blank") {
    return createBlankQuote();
  }
  const found = QUOTE_PRESETS.find((p) => p.id === presetId);
  return found ? found.build() : createBlankQuote();
}

export function slugifyAscii(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function buildQuoteFilename(
  doc: QuoteDocumentV1,
  ext: "json" | "pdf"
): string {
  const baseName =
    slugifyAscii(doc.event.clientName || doc.event.eventTitle || doc.meta.quoteId) ||
    "borrador";
  const pax = Math.max(1, Math.round(doc.event.pax || 1));
  const datePart = new Date().toISOString().slice(0, 10);
  return `cotizacion-fuego-de-patio-${baseName}-${pax}pax-${datePart}.${ext}`;
}

export function normalizeForExport(doc: QuoteDocumentV1): QuoteDocumentV1 {
  const breakdown = calculateQuote(doc);
  const sparseExtras = doc.extras
    .filter((e) => Number.isFinite(e.qty) && e.qty > 0 && EXTRAS_MAP.has(e.id))
    .map((e) => {
      const clean: { id: string; qty: number; customUnitPrice?: number } = {
        id: e.id,
        qty: Math.round(e.qty),
      };
      if (
        e.customUnitPrice !== undefined &&
        Number.isFinite(e.customUnitPrice) &&
        e.customUnitPrice >= 0
      ) {
        clean.customUnitPrice = Math.round(e.customUnitPrice);
      }
      return clean;
    });

  const cleanCustomItems = doc.customItems
    .filter((c) => c.name.trim().length > 0)
    .map((c) => ({
      id: c.id,
      name: c.name.trim(),
      ...(c.detail?.trim() ? { detail: c.detail.trim() } : {}),
      category: c.category || "adicionales",
      billingMode: c.billingMode || "fixed",
      qty: c.billingMode === "fixed" ? Math.max(0, Number(c.qty) || 0) : 1,
      ...(c.unitLabel?.trim() ? { unitLabel: c.unitLabel.trim() } : {}),
      unitPrice:
        c.billingMode === "percent"
          ? Math.max(0, Number(c.unitPrice) || 0)
          : Math.max(0, Math.round(c.unitPrice || 0)),
      enabled: c.enabled !== false,
    }));

  const cleanCustomFields: CustomField[] = doc.event.customFields
    .filter((f) => f.label.trim().length > 0 || f.value.trim().length > 0)
    .map((f) => ({
      id: f.id,
      label: f.label.trim(),
      value: f.value.trim(),
      showInPdf: f.showInPdf !== false,
    }));

  const cleanCustomSections: CustomSection[] = doc.customSections
    .filter((s) => s.title.trim().length > 0 || s.content.trim().length > 0)
    .map((s) => ({
      id: s.id,
      title: s.title.trim(),
      content: s.content.trim(),
      showInPdf: s.showInPdf !== false,
    }));

  return {
    schemaVersion: SCHEMA_VERSION,
    app: APP_ID,
    updatedAt: new Date().toISOString(),
    meta: {
      quoteId: doc.meta.quoteId.trim() || "FDP-BORRADOR",
      version: Math.max(1, Math.round(doc.meta.version || 1)),
      status: doc.meta.status,
      ...(doc.meta.templateName?.trim()
        ? { templateName: doc.meta.templateName.trim() }
        : {}),
    },
    event: {
      ...doc.event,
      clientName: doc.event.clientName.trim(),
      eventTitle: doc.event.eventTitle.trim(),
      eventTypeCustom: (doc.event.eventTypeCustom ?? "").trim(),
      location: doc.event.location.trim(),
      workSpace: (doc.event.workSpace ?? "").trim(),
      timeRange: doc.event.timeRange.trim(),
      contactPhone: doc.event.contactPhone.trim(),
      contactEmail: doc.event.contactEmail.trim(),
      season: doc.event.season.trim() || "2026 - 2027",
      notes: doc.event.notes.trim(),
      pax: Math.max(1, Math.round(doc.event.pax || 1)),
      customFields: cleanCustomFields,
    },
    format: doc.format,
    pricing: doc.pricing,
    menu: {
      ...doc.menu,
      meatGramsPerPax: Math.max(0, Math.round(doc.menu.meatGramsPerPax || 0)),
      meatFixedTotalKg:
        doc.menu.meatFixedTotalKg !== null && doc.menu.meatFixedTotalKg > 0
          ? Math.round(doc.menu.meatFixedTotalKg * 10) / 10
          : null,
      corderoCount: Math.max(0, Math.round(doc.menu.corderoCount || 0)),
      cocktail: {
        ...doc.menu.cocktail,
        bocadosPerPax: Math.max(0, Math.round(doc.menu.cocktail.bocadosPerPax || 0)),
        fixedTotalBocados: Math.max(
          0,
          Math.round(doc.menu.cocktail.fixedTotalBocados || 0)
        ),
        selectedItems: Array.from(new Set(doc.menu.cocktail.selectedItems)),
        customItems: Array.from(
          new Set((doc.menu.cocktail.customItems ?? []).map((x) => x.trim()).filter(Boolean))
        ),
      },
      desserts: {
        ...doc.menu.desserts,
        unitsPerPax: Math.max(1, Math.round(doc.menu.desserts.unitsPerPax || 3)),
        selectedItems: Array.from(new Set(doc.menu.desserts.selectedItems)),
      },
      drinks: {
        ...doc.menu.drinks,
        notes: doc.menu.drinks.notes.trim(),
        selectedSpirits: Array.from(new Set(doc.menu.drinks.selectedSpirits)),
      },
      trasnoche: {
        ...doc.menu.trasnoche,
        items: Array.from(new Set(doc.menu.trasnoche.items)),
      },
    },
    staffing: doc.staffing,
    extras: sparseExtras,
    customItems: cleanCustomItems,
    customSections: cleanCustomSections,
    scope: {
      mode: doc.scope.mode === "custom_only" ? "custom_only" : "auto_plus_custom",
      customIncluded: doc.scope.customIncluded.map((s) => s.trim()).filter(Boolean),
      customNotIncluded: doc.scope.customNotIncluded.map((s) => s.trim()).filter(Boolean),
    },
    venue: doc.venue,
    logistics: {
      ...doc.logistics,
      travelFee: Math.max(0, Math.round(doc.logistics.travelFee || 0)),
      travelNotes: doc.logistics.travelNotes.trim(),
    },
    commercial: {
      ...doc.commercial,
      extraDiscountValue: Math.max(0, Number(doc.commercial.extraDiscountValue || 0)),
      manualAdjustment: Math.round(doc.commercial.manualAdjustment || 0),
      manualAdjustmentReason: doc.commercial.manualAdjustmentReason.trim(),
      validityDays: Math.max(1, Math.round(doc.commercial.validityDays || 30)),
      customTermsNotes: doc.commercial.customTermsNotes.trim(),
      disabledStandardTerms: Array.from(new Set(doc.commercial.disabledStandardTerms)).sort(
        (a, b) => a - b
      ),
      customClauses: doc.commercial.customClauses.map((s) => s.trim()).filter(Boolean),
      pdfOptions: {
        headerLabel:
          doc.commercial.pdfOptions.headerLabel.trim() ||
          DEFAULT_PDF_OPTIONS.headerLabel,
        pricingDisplay: doc.commercial.pdfOptions.pricingDisplay,
        showUnitPrices: doc.commercial.pdfOptions.showUnitPrices !== false,
        showTerms: doc.commercial.pdfOptions.showTerms !== false,
      },
    },
    snapshot: {
      neto: breakdown.neto,
      iva: breakdown.iva,
      total: breakdown.total,
      pricePerPax: breakdown.pricePerPax,
      meatTotalKg: breakdown.meatTotalKg,
      totalBocados: breakdown.totalBocados,
    },
  };
}

export function serializeQuoteToJson(doc: QuoteDocumentV1): string {
  return JSON.stringify(normalizeForExport(doc), null, 2);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function num(v: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function bool(v: unknown, fallback = false): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function strArr(v: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(v)) return fallback;
  return Array.from(
    new Set(
      v.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    )
  );
}

function pickEnum<T extends string>(v: unknown, valid: readonly T[], fallback: T): T {
  return typeof v === "string" && valid.includes(v as T) ? (v as T) : fallback;
}

export type ParseQuoteResult =
  | { ok: true; doc: QuoteDocumentV1; warnings: string[] }
  | { ok: false; error: string };

export function parseAndValidateQuoteJson(rawText: string): ParseQuoteResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: "El contenido JSON está vacío." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Sintaxis inválida";
    return {
      ok: false,
      error: `JSON inválido (${msg}). Revisa comas, comillas y llaves.`,
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error: "El JSON debe ser un objeto con los datos de la cotización.",
    };
  }

  const warnings: string[] = [];
  if (parsed.app !== undefined && parsed.app !== APP_ID) {
    return {
      ok: false,
      error: `El archivo no corresponde al cotizador Fuego de Patio (app: "${String(parsed.app)}").`,
    };
  }
  if (!isRecord(parsed.event) && parsed.format === undefined) {
    return {
      ok: false,
      error:
        "Faltan las secciones principales ('event' y 'format'). Asegúrate de pegar una plantilla JSON válida.",
    };
  }

  // Silently accept v1.0.0 and v1.1.0; warn only for unknown versions
  if (
    parsed.schemaVersion &&
    parsed.schemaVersion !== "1.0.0" &&
    parsed.schemaVersion !== SCHEMA_VERSION
  ) {
    warnings.push(
      `Versión de esquema distinta (${String(parsed.schemaVersion)} → ${SCHEMA_VERSION}). Se normalizó al formato actual.`
    );
  }

  const base = createBlankQuote();
  const defPricing = clonePricing();

  const rawMeta = isRecord(parsed.meta) ? parsed.meta : {};
  const rawEvent = isRecord(parsed.event) ? parsed.event : {};
  const rawPricing = isRecord(parsed.pricing) ? parsed.pricing : {};
  const rawBasePrices = isRecord(rawPricing.basePricePerPax) ? rawPricing.basePricePerPax : {};
  const rawMenu = isRecord(parsed.menu) ? parsed.menu : {};
  const rawCocktail = isRecord(rawMenu.cocktail) ? rawMenu.cocktail : {};
  const rawDesserts = isRecord(rawMenu.desserts) ? rawMenu.desserts : {};
  const rawDrinks = isRecord(rawMenu.drinks) ? rawMenu.drinks : {};
  const rawTrasnoche = isRecord(rawMenu.trasnoche) ? rawMenu.trasnoche : {};
  const rawStaff = isRecord(parsed.staffing) ? parsed.staffing : {};
  const rawScope = isRecord(parsed.scope) ? parsed.scope : {};
  const rawVenue = isRecord(parsed.venue) ? parsed.venue : {};
  const rawLogistics = isRecord(parsed.logistics) ? parsed.logistics : {};
  const rawCommercial = isRecord(parsed.commercial) ? parsed.commercial : {};
  const rawPdfOptions = isRecord(rawCommercial.pdfOptions) ? rawCommercial.pdfOptions : {};

  // Validate scaleTiers
  let scaleTiers = defPricing.scaleTiers;
  if (Array.isArray(rawPricing.scaleTiers) && rawPricing.scaleTiers.length > 0) {
    const cleanTiers = rawPricing.scaleTiers
      .filter(isRecord)
      .map((t) => ({
        minPax: Math.max(1, Math.round(num(t.minPax, 1, 1, 99999))),
        maxPax: Math.max(1, Math.round(num(t.maxPax, 9999, 1, 99999))),
        factor: num(t.factor, 1, 0.1, 5),
        label: str(t.label, "Tramo"),
      }));
    if (cleanTiers.length > 0) scaleTiers = cleanTiers;
  }

  const pricing: PricingConfig = {
    basePricePerPax: {
      libre: Math.round(num(rawBasePrices.libre, 0, 0)),
      piqueo_parrilla: Math.round(num(rawBasePrices.piqueo_parrilla, defPricing.basePricePerPax.piqueo_parrilla, 0)),
      buffet_asador: Math.round(num(rawBasePrices.buffet_asador, defPricing.basePricePerPax.buffet_asador, 0)),
      coctel_malon: Math.round(num(rawBasePrices.coctel_malon, defPricing.basePricePerPax.coctel_malon, 0)),
    },
    scaleTiers,
    scaleOverride:
      rawPricing.scaleOverride === null || rawPricing.scaleOverride === undefined
        ? null
        : num(rawPricing.scaleOverride, 1, 0.1, 5),
    bocadoUnitPrice: Math.round(num(rawPricing.bocadoUnitPrice, defPricing.bocadoUnitPrice, 0)),
    mediterraneaPerPax: Math.round(num(rawPricing.mediterraneaPerPax, defPricing.mediterraneaPerPax, 0)),
    corderoUnitPrice: Math.round(num(rawPricing.corderoUnitPrice, defPricing.corderoUnitPrice, 0)),
    postresPerPax: Math.round(num(rawPricing.postresPerPax, defPricing.postresPerPax, 0)),
    cafePerPax: Math.round(num(rawPricing.cafePerPax, defPricing.cafePerPax, 0)),
    mocktailsPerPax: Math.round(num(rawPricing.mocktailsPerPax, defPricing.mocktailsPerPax, 0)),
    aperitivoBarraPerPax: Math.round(num(rawPricing.aperitivoBarraPerPax, defPricing.aperitivoBarraPerPax, 0)),
    barraSoloServicioFixed: Math.round(num(rawPricing.barraSoloServicioFixed, defPricing.barraSoloServicioFixed, 0)),
    trasnochePerPax: Math.round(num(rawPricing.trasnochePerPax, defPricing.trasnochePerPax, 0)),
    vajillaCompletaPerPax: Math.round(num(rawPricing.vajillaCompletaPerPax, defPricing.vajillaCompletaPerPax, 0)),
    mobiliarioComedorPerPax: Math.round(num(rawPricing.mobiliarioComedorPerPax, defPricing.mobiliarioComedorPerPax, 0)),
  };

  // Extras
  const extras: QuoteDocumentV1["extras"] = [];
  if (Array.isArray(parsed.extras)) {
    for (const item of parsed.extras) {
      if (!isRecord(item)) continue;
      const id = str(item.id);
      if (!EXTRAS_MAP.has(id)) {
        warnings.push(`Adicional desconocido omitido: "${id}".`);
        continue;
      }
      const qty = Math.round(num(item.qty, 0, 0, 500));
      if (qty <= 0) continue;
      const entry: QuoteDocumentV1["extras"][number] = { id, qty };
      if (item.customUnitPrice !== undefined && item.customUnitPrice !== null) {
        entry.customUnitPrice = Math.round(num(item.customUnitPrice, 0, 0));
      }
      extras.push(entry);
    }
  }

  // Custom items (silently upgrade v1.0.0 shape)
  const customItems: QuoteDocumentV1["customItems"] = [];
  if (Array.isArray(parsed.customItems)) {
    parsed.customItems.forEach((item, idx) => {
      if (!isRecord(item)) return;
      const name = str(item.name);
      if (!name.trim() && num(item.unitPrice, 0, 0) === 0) return;
      const billingMode = pickEnum(item.billingMode, VALID_BILLING_MODES, "fixed");
      customItems.push({
        id: str(item.id, `custom-${idx + 1}`),
        name,
        ...(str(item.detail).trim() ? { detail: str(item.detail) } : {}),
        category: pickEnum(item.category, VALID_CATEGORIES, "adicionales"),
        billingMode,
        qty: num(item.qty, 1, 0, 10000),
        ...(str(item.unitLabel).trim() ? { unitLabel: str(item.unitLabel) } : {}),
        unitPrice:
          billingMode === "percent"
            ? num(item.unitPrice, 0, 0, 500)
            : Math.round(num(item.unitPrice, 0, 0)),
        enabled: bool(item.enabled, true),
      });
    });
  }

  // Custom fields
  const customFields: CustomField[] = [];
  if (Array.isArray(rawEvent.customFields)) {
    rawEvent.customFields.forEach((f, idx) => {
      if (!isRecord(f)) return;
      customFields.push({
        id: str(f.id, `cf-${idx + 1}`),
        label: str(f.label),
        value: str(f.value),
        showInPdf: bool(f.showInPdf, true),
      });
    });
  }

  // Custom sections
  const customSections: CustomSection[] = [];
  if (Array.isArray(parsed.customSections)) {
    parsed.customSections.forEach((s, idx) => {
      if (!isRecord(s)) return;
      customSections.push({
        id: str(s.id, `cs-${idx + 1}`),
        title: str(s.title),
        content: str(s.content),
        showInPdf: bool(s.showInPdf, true),
      });
    });
  }

  // Disabled standard terms
  const disabledStandardTerms = Array.isArray(rawCommercial.disabledStandardTerms)
    ? Array.from(
        new Set(
          rawCommercial.disabledStandardTerms
            .map((x) => Number(x))
            .filter((n) => Number.isInteger(n) && n >= 0 && n < 50)
        )
      )
    : [];

  // Venue
  const venueIdRaw = str(rawVenue.venueId, "none");
  const matchedVenue = VENUES_CATALOG.find((v) => v.id === venueIdRaw) ?? VENUES_CATALOG[0];
  if (venueIdRaw !== "none" && matchedVenue.id === "none") {
    warnings.push(`Venue desconocido ("${venueIdRaw}"), se cambió a recinto propio.`);
  }
  const optionIdRaw = str(rawVenue.optionId);
  const validOption =
    matchedVenue.options.find((o) => o.id === optionIdRaw)?.id ??
    matchedVenue.options[0].id;

  // Schedule
  let paymentSchedule: [number, number, number] = [30, 30, 40];
  if (
    Array.isArray(rawCommercial.paymentSchedule) &&
    rawCommercial.paymentSchedule.length === 3
  ) {
    paymentSchedule = [
      Math.round(num(rawCommercial.paymentSchedule[0], 30, 0, 100)),
      Math.round(num(rawCommercial.paymentSchedule[1], 30, 0, 100)),
      Math.round(num(rawCommercial.paymentSchedule[2], 40, 0, 100)),
    ];
  }

  const doc: QuoteDocumentV1 = {
    schemaVersion: SCHEMA_VERSION,
    app: APP_ID,
    updatedAt: str(parsed.updatedAt, new Date().toISOString()),
    meta: {
      quoteId: str(rawMeta.quoteId, base.meta.quoteId),
      version: Math.max(1, Math.round(num(rawMeta.version, 1, 1, 999))),
      status: pickEnum(rawMeta.status, VALID_STATUS, "borrador"),
      ...(str(rawMeta.templateName) ? { templateName: str(rawMeta.templateName) } : {}),
    },
    event: {
      clientName: str(rawEvent.clientName),
      eventTitle: str(rawEvent.eventTitle),
      eventType: pickEnum(rawEvent.eventType, VALID_EVENT_TYPES, "otro"),
      eventTypeCustom: str(rawEvent.eventTypeCustom),
      date: str(rawEvent.date, base.event.date),
      timeRange: str(rawEvent.timeRange, "Por confirmar"),
      location: str(rawEvent.location, ""),
      workSpace: str(rawEvent.workSpace),
      pax: Math.max(1, Math.round(num(rawEvent.pax, 50, 1, 5000))),
      contactPhone: str(rawEvent.contactPhone),
      contactEmail: str(rawEvent.contactEmail),
      channel: pickEnum(rawEvent.channel, VALID_CHANNELS, "directo"),
      season: str(rawEvent.season, "2026 - 2027"),
      notes: str(rawEvent.notes),
      customFields,
    },
    format: pickEnum(parsed.format, VALID_FORMATS, "libre"),
    pricing,
    menu: {
      meatGramsPerPax: Math.round(num(rawMenu.meatGramsPerPax, 450, 0, 2000)),
      meatFixedTotalKg:
        rawMenu.meatFixedTotalKg === null || rawMenu.meatFixedTotalKg === undefined
          ? null
          : num(rawMenu.meatFixedTotalKg, 0, 0, 5000),
      selectedCuts: strArr(rawMenu.selectedCuts),
      corderoCount: Math.round(num(rawMenu.corderoCount, 0, 0, 50)),
      cocktail: {
        enabled: bool(rawCocktail.enabled, false),
        mode: rawCocktail.mode === "fixed_total" ? "fixed_total" : "per_pax",
        bocadosPerPax: Math.round(num(rawCocktail.bocadosPerPax, 6, 0, 50)),
        fixedTotalBocados: Math.round(num(rawCocktail.fixedTotalBocados, 300, 0, 50000)),
        selectedItems: strArr(rawCocktail.selectedItems),
        customItems: strArr(rawCocktail.customItems),
      },
      mediterranea: bool(rawMenu.mediterranea, false),
      hotSides: strArr(rawMenu.hotSides),
      coldSides: strArr(rawMenu.coldSides),
      mesonCampestre: bool(rawMenu.mesonCampestre, false),
      desserts: {
        enabled: bool(rawDesserts.enabled, false),
        unitsPerPax: Math.round(num(rawDesserts.unitsPerPax, 3, 1, 20)),
        selectedItems: strArr(rawDesserts.selectedItems),
      },
      coffeeStation: bool(rawMenu.coffeeStation, false),
      drinks: {
        mode: pickEnum(rawDrinks.mode, VALID_DRINKS, "cliente"),
        mocktails: bool(rawDrinks.mocktails, false),
        selectedSpirits: strArr(rawDrinks.selectedSpirits),
        notes: str(rawDrinks.notes),
      },
      trasnoche: {
        enabled: bool(rawTrasnoche.enabled, false),
        items: strArr(rawTrasnoche.items),
      },
      tableware: pickEnum(rawMenu.tableware, VALID_TABLEWARE, "desechables"),
      diningFurniture: bool(rawMenu.diningFurniture, false),
    },
    staffing: {
      autoCalculate: bool(rawStaff.autoCalculate, true),
      chefAsador: Math.round(num(rawStaff.chefAsador, 0, 0, 50)),
      cocineros: Math.round(num(rawStaff.cocineros, 0, 0, 100)),
      copero: Math.round(num(rawStaff.copero, 0, 0, 50)),
      garzones: Math.round(num(rawStaff.garzones, 0, 0, 100)),
      barman: Math.round(num(rawStaff.barman, 0, 0, 50)),
      ayudanteBarman: Math.round(num(rawStaff.ayudanteBarman, 0, 0, 50)),
      encargadoSalon: Math.round(num(rawStaff.encargadoSalon, 0, 0, 20)),
    },
    extras,
    customItems,
    customSections,
    scope: {
      mode: rawScope.mode === "custom_only" ? "custom_only" : "auto_plus_custom",
      customIncluded: strArr(rawScope.customIncluded),
      customNotIncluded: strArr(rawScope.customNotIncluded),
    },
    venue: {
      venueId: matchedVenue.id,
      optionId: validOption,
      customPrice:
        rawVenue.customPrice === null || rawVenue.customPrice === undefined
          ? null
          : Math.round(num(rawVenue.customPrice, 0, 0)),
    },
    logistics: {
      travelZone: pickEnum(rawLogistics.travelZone, VALID_ZONES, "gran_concepcion"),
      travelFee: Math.round(num(rawLogistics.travelFee, 0, 0)),
      travelNotes: str(rawLogistics.travelNotes),
    },
    commercial: {
      matrimoniosClDiscount: bool(rawCommercial.matrimoniosClDiscount, false),
      extraDiscountType:
        rawCommercial.extraDiscountType === "percent" ? "percent" : "fixed",
      extraDiscountValue: num(rawCommercial.extraDiscountValue, 0, 0),
      manualAdjustment: Math.round(num(rawCommercial.manualAdjustment, 0)),
      manualAdjustmentReason: str(rawCommercial.manualAdjustmentReason),
      includeIva: bool(rawCommercial.includeIva, false),
      validityDays: Math.round(num(rawCommercial.validityDays, 30, 1, 365)),
      paymentSchedule,
      customTermsNotes: str(rawCommercial.customTermsNotes),
      disabledStandardTerms,
      customClauses: strArr(rawCommercial.customClauses),
      pdfOptions: {
        headerLabel: str(
          rawPdfOptions.headerLabel,
          DEFAULT_PDF_OPTIONS.headerLabel
        ),
        pricingDisplay: pickEnum(
          rawPdfOptions.pricingDisplay,
          VALID_PDF_MODES,
          DEFAULT_PDF_OPTIONS.pricingDisplay
        ),
        showUnitPrices: bool(
          rawPdfOptions.showUnitPrices,
          DEFAULT_PDF_OPTIONS.showUnitPrices
        ),
        showTerms: bool(rawPdfOptions.showTerms, DEFAULT_PDF_OPTIONS.showTerms),
      },
    },
  };

  return { ok: true, doc, warnings };
}

export function buildWhatsAppSummary(
  doc: QuoteDocumentV1,
  breakdown: QuoteBreakdown
): string {
  const clientName = doc.event.clientName.trim();
  const title = doc.event.eventTitle.trim() || clientName || doc.meta.quoteId;
  const greeting = clientName
    ? `¡Hola *${clientName}*! 🔥 Te compartimos tu propuesta de *Fuego de Patio*:`
    : "¡Hola! 🔥 Te compartimos la propuesta de *Fuego de Patio*:";

  const lines: string[] = [
    greeting,
    `*${doc.commercial.pdfOptions.headerLabel || "COTIZACIÓN DE SERVICIO"}* (${doc.meta.quoteId} · v${doc.meta.version})`,
    "",
    "📅 *Detalles del evento*",
    `• Propuesta: ${title}`,
    `• Tipo de evento: ${getEventTypeLabel(doc.event)}`,
    `• Fecha: ${formatDateEs(doc.event.date)}`,
    `• Comuna / Lugar: ${doc.event.location.trim() || "Por confirmar"}`,
  ];

  if (doc.event.workSpace?.trim()) {
    lines.push(`• Espacio donde se trabajará: ${doc.event.workSpace.trim()}`);
  }

  lines.push(`• Invitados: ${doc.event.pax} PAX`);

  if (doc.event.contactPhone.trim()) {
    lines.push(`• Teléfono contacto: ${doc.event.contactPhone.trim()}`);
  }

  const visibleFields = doc.event.customFields.filter(
    (f) => f.showInPdf && f.label.trim() && f.value.trim()
  );
  for (const f of visibleFields) {
    lines.push(`• ${f.label.trim()}: ${f.value.trim()}`);
  }

  lines.push("", "🍖 *Resumen de la propuesta*");
  if (doc.commercial.pdfOptions.pricingDisplay === "paquete_cerrado") {
    lines.push(`• Propuesta integral (${doc.event.pax} PAX): ${formatClp(breakdown.subtotalBeforeDiscounts)}`);
  } else {
    lines.push(...breakdown.lines.map((l) => `• ${l.label}: ${formatClp(l.subtotal)}`));
  }

  if (breakdown.matrimoniosClDiscountAmount > 0) {
    lines.push(`• Descuento Matrimonios.cl (3%): -${formatClp(breakdown.matrimoniosClDiscountAmount)}`);
  }
  if (breakdown.extraDiscountAmount > 0) {
    lines.push(`• Descuento adicional: -${formatClp(breakdown.extraDiscountAmount)}`);
  }
  if (breakdown.manualAdjustment !== 0) {
    lines.push(`• Ajuste manual: ${formatClp(breakdown.manualAdjustment)}`);
  }

  lines.push("", "💰 *Inversión*");
  lines.push(`• Total Neto: *${formatClp(breakdown.neto)}* (${formatClp(breakdown.pricePerPax)} / PAX)`);
  if (doc.commercial.includeIva) {
    lines.push(`• IVA (19%): ${formatClp(breakdown.iva)}`);
    lines.push(`• Total con IVA: *${formatClp(breakdown.total)}*`);
  } else {
    lines.push("_(Valores netos, no incluyen IVA)_");
  }

  lines.push(
    "",
    "📌 *Plan de pagos*",
    `• ${breakdown.installments.map((i) => `${i.percentage}% (${formatClp(i.amount)})`).join("  |  ")}`,
    `• Validez de la propuesta: ${doc.commercial.validityDays} días corridos.`,
    "",
    "¿Qué te parece? Quedamos atentos para ajustar cualquier detalle o confirmar tu fecha. ¡Saludos de *Fuego de Patio*!"
  );

  return lines.join("\n");
}
