"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { calculateQuote } from "@/lib/cotizador/calculator";
import { exportQuoteToPdf } from "@/lib/cotizador/pdf";
import {
  buildWhatsAppSummary,
  createDefaultQuote,
  formatClp,
  parseAndValidateQuoteJson,
} from "@/lib/cotizador/schema";
import type { EventType, QuoteDocumentV1, QuoteFormat } from "@/lib/cotizador/types";
import type { CrmDealRow, CrmQuoteRow } from "@/components/crm/types";
import { DEAL_STAGE_MAP } from "@/lib/crm/constants";
import CustomBuilderTab from "./CustomBuilderTab";
import EventoTab from "./EventoTab";
import ExtrasTab from "./ExtrasTab";
import {
  IconCalendar,
  IconCheck,
  IconCode,
  IconEye,
  IconFileText,
  IconLayers,
  IconListPlus,
  IconLogout,
  IconSliders,
  IconUtensils,
} from "./Icons";
import LoginGate from "./LoginGate";
import MenuTab from "./MenuTab";
import SummaryPanel from "./SummaryPanel";
import TarifasTab from "./TarifasTab";

const PdfPreviewPanel = dynamic(() => import("./PdfPreviewPanel"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 flex-col items-center justify-center rounded-2xl border border-brand-charcoal/10 bg-white/80 p-6 text-center text-xs text-brand-charcoal/60">
      <div className="mb-3 h-7 w-7 animate-spin rounded-full border-2 border-brand-gold border-t-transparent" />
      <p className="font-semibold text-brand-charcoal">Cargando motor de vista previa PDF...</p>
    </div>
  ),
});

const JsonModal = dynamic(() => import("./JsonModal"), { ssr: false });
const PresetsModal = dynamic(() => import("./PresetsModal"), { ssr: false });

const DRAFT_KEY = "fdp_cotizador_draft_v1";

type TabId =
  | "evento"
  | "a_medida"
  | "menu"
  | "extras"
  | "tarifas"
  | "resumen"
  | "vista_pdf";

const TABS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "evento", label: "Evento", icon: IconCalendar },
  { id: "a_medida", label: "A medida", icon: IconListPlus },
  { id: "menu", label: "Menú", icon: IconUtensils },
  { id: "extras", label: "Extras", icon: IconLayers },
  { id: "tarifas", label: "Tarifas", icon: IconSliders },
  { id: "resumen", label: "Resumen", icon: IconFileText },
  { id: "vista_pdf", label: "Vista PDF", icon: IconEye },
];

function loadInitialDraft(): QuoteDocumentV1 {
  try {
    if (typeof window !== "undefined") {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const res = parseAndValidateQuoteJson(raw);
        if (res.ok) return res.doc;
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return createDefaultQuote("blank");
}

function guessFormatFromDeal(deal: CrmDealRow): QuoteFormat {
  const joined = deal.interestedGastronomy.join(" ").toLowerCase();
  if (joined.includes("buffet")) return "buffet_asador";
  if (joined.includes("piqueo")) return "piqueo_parrilla";
  if (joined.includes("cóctel") || joined.includes("coctel")) return "coctel_malon";
  return "libre";
}

function mapEventTypeFromDeal(raw: string): EventType {
  if (
    raw === "matrimonio" ||
    raw === "cumpleanos" ||
    raw === "corporativo" ||
    raw === "celebracion" ||
    raw === "otro"
  ) {
    return raw;
  }
  return "otro";
}

function buildDocFromDeal(deal: CrmDealRow): QuoteDocumentV1 {
  const base = createDefaultQuote("blank");
  const guessedFormat = guessFormatFromDeal(deal);
  return {
    ...base,
    format: guessedFormat,
    event: {
      ...base.event,
      clientName: deal.clientName,
      eventTitle: deal.title,
      eventType: mapEventTypeFromDeal(deal.eventType),
      eventTypeCustom: deal.eventTypeCustom || "",
      date: deal.eventDate ? String(deal.eventDate).slice(0, 10) : base.event.date,
      timeRange: deal.timeRange || "Por confirmar",
      location: deal.venueName
        ? `${deal.comuna} (${deal.venueName})`.trim()
        : deal.comuna,
      workSpace: deal.workSpace || "",
      pax: deal.pax || 50,
      contactPhone: deal.clientPhone || "",
      contactEmail: deal.clientEmail || "",
      channel: deal.channel === "matrimonios_cl" ? "matrimonios_cl" : "directo",
      notes: deal.notes || "",
    },
    menu: {
      ...base.menu,
      corderoCount: deal.interestedGastronomy.some((g) =>
        g.toLowerCase().includes("cordero")
      )
        ? 1
        : 0,
      mesonCampestre: guessedFormat === "piqueo_parrilla",
      tableware:
        guessedFormat === "buffet_asador" ? "vajilla_completa" : "desechables",
    },
    commercial: {
      ...base.commercial,
      matrimoniosClDiscount: deal.channel === "matrimonios_cl",
    },
  };
}

function parseQuoteDoc(quote?: CrmQuoteRow | null): QuoteDocumentV1 | null {
  if (!quote?.documentJson) return null;
  const parsed = parseAndValidateQuoteJson(JSON.stringify(quote.documentJson));
  return parsed.ok ? parsed.doc : null;
}

interface CotizadorWorkspaceProps {
  logout?: () => void;
  embedded?: boolean;
  initialQuoteDbId?: number | null;
  initialDealId?: number | null;
  initialDeals?: CrmDealRow[];
  initialQuote?: CrmQuoteRow | null;
  initialDeal?: CrmDealRow | null;
}

function CotizadorWorkspace({
  logout,
  embedded = false,
  initialQuoteDbId = null,
  initialDealId = null,
  initialDeals,
  initialQuote = null,
  initialDeal = null,
}: CotizadorWorkspaceProps) {
  const router = useRouter();
  const initialParsedQuote = useMemo(
    () => parseQuoteDoc(initialQuote),
    [initialQuote]
  );

  const [doc, setDoc] = useState<QuoteDocumentV1>(() => {
    if (initialParsedQuote) return initialParsedQuote;
    if (initialDeal) return buildDocFromDeal(initialDeal);
    if (embedded && (initialQuoteDbId || initialDealId)) {
      return createDefaultQuote("blank");
    }
    return loadInitialDraft();
  });
  const [activeTab, setActiveTab] = useState<TabId>("evento");
  const [sidebarMode, setSidebarMode] = useState<"resumen" | "pdf">("resumen");
  const [jsonModal, setJsonModal] = useState<{
    open: boolean;
    mode: "export" | "import";
  }>({ open: false, mode: "export" });
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    tone: "ok" | "warn" | "error";
  } | null>(null);

  // CRM integration state
  const [deals, setDeals] = useState<CrmDealRow[]>(initialDeals ?? []);
  const [savedQuoteDbId, setSavedQuoteDbId] = useState<number | null>(
    initialQuote?.id ?? initialQuoteDbId
  );
  const [linkedDealId, setLinkedDealId] = useState<number | null>(
    initialQuote?.dealId ?? initialDeal?.id ?? initialDealId
  );
  const [isDirty, setIsDirty] = useState(Boolean(!initialParsedQuote && initialDeal));
  const [isSavingCrm, setIsSavingCrm] = useState(false);
  const [isSyncingPayments, setIsSyncingPayments] = useState(false);
  const [isHydratingCrm, setIsHydratingCrm] = useState(
    Boolean(
      embedded &&
        ((initialQuoteDbId && !initialParsedQuote) ||
          (initialDealId && !initialQuoteDbId && !initialDeal))
    )
  );
  const hydratedRef = useRef(Boolean(initialParsedQuote || initialDeal));

  const showToast = useCallback(
    (message: string, tone: "ok" | "warn" | "error" = "ok") => {
      setToast({ message, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Client fallback hydration only when SSR props were not supplied
  useEffect(() => {
    if (!embedded) return;
    const needDeals = initialDeals === undefined;
    const needQuoteOrDeal = !hydratedRef.current && Boolean(initialQuoteDbId || initialDealId);
    if (!needDeals && !needQuoteOrDeal) return;

    let cancelled = false;
    async function hydrate() {
      try {
        if (needDeals) {
          const dealsRes = await fetch("/api/crm/deals", { cache: "no-store" });
          if (dealsRes.ok && !cancelled) {
            const j = await dealsRes.json();
            setDeals(j.deals || []);
          }
        }

        if (hydratedRef.current) return;
        hydratedRef.current = true;

        if (initialQuoteDbId) {
          const qRes = await fetch(`/api/crm/quotes/${initialQuoteDbId}`, {
            cache: "no-store",
          });
          if (qRes.ok && !cancelled) {
            const j = (await qRes.json()) as { quote: CrmQuoteRow };
            const parsedDoc = parseQuoteDoc(j.quote);
            if (parsedDoc) {
              setDoc(parsedDoc);
              setSavedQuoteDbId(j.quote.id);
              setLinkedDealId(j.quote.dealId);
              setIsDirty(false);
            }
          } else if (!cancelled) {
            showToast("No se pudo cargar la cotización desde el CRM", "error");
          }
        } else if (initialDealId) {
          const dRes = await fetch(`/api/crm/deals/${initialDealId}`, {
            cache: "no-store",
          });
          if (dRes.ok && !cancelled) {
            const j = (await dRes.json()) as { deal: CrmDealRow };
            const deal = j.deal;
            if (deal) {
              setDoc(buildDocFromDeal(deal));
              setLinkedDealId(deal.id);
              setSavedQuoteDbId(null);
              setIsDirty(true);
              showToast(`Datos cargados desde "${deal.title}"`, "ok");
            }
          }
        }
      } finally {
        if (!cancelled) setIsHydratingCrm(false);
      }
    }

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [embedded, initialDealId, initialDeals, initialQuoteDbId, showToast]);

  // Auto-save draft locally (standalone / backup)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify(doc));
      } catch {
        // Ignore quota errors
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [doc]);

  const breakdown = useMemo(() => calculateQuote(doc), [doc]);

  const customBadgeCount =
    doc.customItems.filter((c) => c.enabled !== false).length +
    doc.customSections.length;

  const updateDoc = (updater: (prev: QuoteDocumentV1) => QuoteDocumentV1) => {
    setIsDirty(true);
    setDoc((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleSaveToCrm = async (createNewVersion = false) => {
    if (!embedded || isSavingCrm) return;
    setIsSavingCrm(true);
    try {
      const shouldCreate = createNewVersion || !savedQuoteDbId;
      const url = shouldCreate
        ? "/api/crm/quotes"
        : `/api/crm/quotes/${savedQuoteDbId}`;
      const method = shouldCreate ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document: doc,
          dealId: linkedDealId,
          autoCreateDeal: !linkedDealId,
          createNewVersion,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "No se pudo guardar en CRM", "error");
        return;
      }

      const saved = json.quote as CrmQuoteRow;
      if (saved.documentJson) {
        const parsed = parseAndValidateQuoteJson(
          JSON.stringify(saved.documentJson)
        );
        if (parsed.ok) setDoc(parsed.doc);
      }
      setSavedQuoteDbId(saved.id);
      if (saved.dealId) setLinkedDealId(saved.dealId);
      setIsDirty(false);

      // Refresh deals list in case a new deal was auto-created
      const dealsRes = await fetch("/api/crm/deals", { cache: "no-store" });
      if (dealsRes.ok) {
        const dj = await dealsRes.json();
        setDeals(dj.deals || []);
      }

      router.replace(`/crm/cotizador?quoteId=${saved.id}`, { scroll: false });
      showToast(
        createNewVersion
          ? `Nueva versión guardada: ${saved.quoteNumber} (v${saved.version})`
          : `Guardado en Neon CRM: ${saved.quoteNumber}`,
        "ok"
      );
    } catch {
      showToast("Error de red al guardar en CRM", "error");
    } finally {
      setIsSavingCrm(false);
    }
  };

  const handleSyncPayments = async () => {
    if (!savedQuoteDbId || !linkedDealId || isSyncingPayments) return;
    setIsSyncingPayments(true);
    try {
      const res = await fetch(`/api/crm/quotes/${savedQuoteDbId}/sync-payments`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "No se pudieron sincronizar cuotas", "error");
        return;
      }
      showToast(
        `Cuotas sincronizadas en el evento (${json.createdCount} creada/s)`,
        "ok"
      );
    } finally {
      setIsSyncingPayments(false);
    }
  };

  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const filename = await exportQuoteToPdf(doc, breakdown);
      showToast(`PDF descargado: ${filename}`, "ok");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "No se pudo generar el PDF.";
      showToast(msg, "error");
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppSummary(doc, breakdown);
    try {
      await navigator.clipboard.writeText(text);
      showToast("Resumen copiado para pegar en WhatsApp", "ok");
    } catch {
      showToast("No se pudo acceder al portapapeles", "error");
    }
  };

  const handleToggleBarQuick = () => {
    updateDoc((prev) => ({
      ...prev,
      menu: {
        ...prev.menu,
        drinks: {
          ...prev.menu.drinks,
          mode:
            prev.menu.drinks.mode === "barra_completa"
              ? "solo_servicio"
              : "barra_completa",
        },
      },
    }));
    showToast(
      doc.menu.drinks.mode === "barra_completa"
        ? "Cambiado a modalidad Sin Barra (solo servicio + barman)"
        : "Cambiado a modalidad Barra Completa",
      "ok"
    );
  };

  const handleLoadJson = (nextDoc: QuoteDocumentV1, warnings: string[]) => {
    setDoc(nextDoc);
    setIsDirty(true);
    setActiveTab("resumen");
    if (warnings.length > 0) {
      showToast(`JSON cargado con ${warnings.length} aviso(s)`, "warn");
    } else {
      showToast("Cotización cargada desde JSON", "ok");
    }
  };

  const handleSelectPreset = (nextDoc: QuoteDocumentV1, label: string) => {
    setDoc(nextDoc);
    setIsDirty(true);
    if (!nextDoc.meta.templateName) {
      setActiveTab("a_medida");
    }
    showToast(`Cargado: ${label}`, "ok");
  };

  const handleStartBlank = (blankDoc: QuoteDocumentV1) => {
    setDoc(blankDoc);
    setSavedQuoteDbId(null);
    setIsDirty(true);
    showToast("Cotización en blanco lista (modo libre)", "ok");
  };

  if (isHydratingCrm) {
    return (
      <div className="cotizador-app flex min-h-[70svh] items-center justify-center bg-brand-cream px-4">
        <div className="flex items-center gap-3 text-brand-charcoal/80">
          <div className="size-6 animate-spin rounded-full border-2 border-brand-gold border-t-transparent" />
          <span className="text-sm font-semibold">
            Cargando datos desde Neon CRM...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="cotizador-app flex min-h-[100svh] flex-col pb-24 lg:pb-10">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-brand-cream/10 bg-brand-charcoal text-brand-cream shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {embedded ? (
              <Link
                href="/crm/cotizaciones"
                className="inline-flex min-h-8 shrink-0 items-center rounded-lg border border-brand-cream/20 bg-white/5 px-2 text-[11px] font-bold text-brand-gold hover:bg-white/10 lg:hidden"
              >
                ← CRM
              </Link>
            ) : (
              <Image
                src="/brand/isotipo-fogata.png"
                alt="Fuego de Patio"
                width={36}
                height={36}
                className="size-8 shrink-0 object-contain sm:size-9"
              />
            )}
            <div className="min-w-0">
              <p className="ctz-display truncate text-base font-bold leading-tight text-brand-cream sm:text-lg">
                Cotizador Fuego de Patio
              </p>
              <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
                {doc.meta.quoteId} · v{doc.meta.version} ·{" "}
                {doc.format === "libre" ? "Modo libre" : "Catálogo"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {embedded && (
              <button
                type="button"
                onClick={() => void handleSaveToCrm(false)}
                disabled={isSavingCrm}
                className="hidden sm:inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-60"
              >
                <IconCheck className="size-3.5" />
                <span>
                  {isSavingCrm
                    ? "Guardando..."
                    : savedQuoteDbId
                    ? "Guardar"
                    : "Guardar en CRM"}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setJsonModal({ open: true, mode: "export" })}
              aria-label="Abrir JSON"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-brand-cream/20 bg-white/5 px-2.5 text-xs font-bold text-brand-cream transition hover:bg-white/10 sm:px-3"
            >
              <IconCode className="size-4 text-brand-gold" />
              <span className="hidden sm:inline">JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-brand-gold px-2.5 text-xs font-bold text-brand-charcoal transition hover:brightness-95 disabled:opacity-60 sm:px-3.5"
            >
              <IconFileText className="size-4" />
              <span>{isExportingPdf ? "..." : "PDF"}</span>
            </button>
            {logout && (
              <button
                type="button"
                onClick={logout}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="inline-flex size-9 items-center justify-center rounded-xl border border-brand-cream/15 text-brand-cream/80 transition hover:bg-white/10 hover:text-brand-gold"
              >
                <IconLogout className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* CRM Sync Bar */}
        {embedded && (
          <div className="border-t border-brand-cream/10 bg-[#231811] px-3 py-2 sm:px-6">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-bold ${
                    isDirty
                      ? "bg-amber-500/20 text-amber-300"
                      : savedQuoteDbId
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-white/10 text-brand-cream/75"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      isDirty
                        ? "bg-amber-400"
                        : savedQuoteDbId
                        ? "bg-emerald-400"
                        : "bg-brand-cream/60"
                    }`}
                  />
                  {isDirty
                    ? "Cambios sin guardar"
                    : savedQuoteDbId
                    ? `Guardado en Neon CRM · ${doc.meta.quoteId}`
                    : "Borrador nuevo"}
                </span>

                <select
                  value={linkedDealId ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLinkedDealId(val ? Number(val) : null);
                    setIsDirty(true);
                  }}
                  aria-label="Evento vinculado en CRM"
                  className="w-full min-w-0 rounded-lg border border-brand-cream/20 bg-brand-charcoal px-2.5 py-1.5 text-[11px] font-semibold text-brand-cream focus:border-brand-gold focus:outline-none sm:w-auto sm:max-w-xs sm:py-1"
                >
                  <option value="">
                    Crear cliente y evento automáticamente
                  </option>
                  {deals.map((d) => {
                    const st = DEAL_STAGE_MAP.get(d.stage)?.shortLabel ?? d.stage;
                    return (
                      <option key={d.id} value={d.id}>
                        [{st}] {d.title} ({d.pax}p)
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {savedQuoteDbId && (
                  <button
                    type="button"
                    onClick={() => void handleSaveToCrm(true)}
                    disabled={isSavingCrm}
                    className="rounded-lg border border-brand-cream/20 bg-white/5 px-2.5 py-1 font-bold text-brand-cream transition hover:bg-white/10 disabled:opacity-50"
                  >
                    Guardar v{doc.meta.version + 1}
                  </button>
                )}
                {savedQuoteDbId && linkedDealId && (
                  <button
                    type="button"
                    onClick={() => void handleSyncPayments()}
                    disabled={isSyncingPayments}
                    className="rounded-lg border border-brand-gold/40 bg-brand-gold/15 px-2.5 py-1 font-bold text-brand-gold transition hover:bg-brand-gold/25 disabled:opacity-50"
                  >
                    {isSyncingPayments ? "Sincronizando..." : "Sincronizar cuotas"}
                  </button>
                )}
                {linkedDealId && (
                  <Link
                    href={`/crm/eventos/${linkedDealId}`}
                    className="rounded-lg bg-white/10 px-2.5 py-1 font-bold text-brand-cream transition hover:bg-white/15"
                  >
                    Ver evento →
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step Tabs */}
        <nav
          aria-label="Secciones del cotizador"
          className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-brand-cream/8 px-3 py-1.5 sm:px-6"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
                  active
                    ? "bg-brand-gold text-brand-charcoal"
                    : "text-brand-cream/75 hover:bg-white/10 hover:text-brand-cream"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{tab.label}</span>
                {tab.id === "a_medida" && customBadgeCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                      active
                        ? "bg-brand-charcoal text-brand-gold"
                        : "bg-brand-gold/25 text-brand-gold"
                    }`}
                  >
                    {customBadgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main
        className={`mx-auto w-full flex-1 px-3 py-4 sm:px-6 sm:py-6 ${
          sidebarMode === "pdf" && activeTab !== "vista_pdf"
            ? "max-w-[1440px]"
            : "max-w-7xl"
        }`}
      >
        <div
          className={`grid grid-cols-1 gap-6 lg:items-start ${
            sidebarMode === "pdf" && activeTab !== "vista_pdf"
              ? "lg:grid-cols-[minmax(0,1fr)_440px] xl:grid-cols-[minmax(0,1fr)_540px]"
              : "lg:grid-cols-[minmax(0,1fr)_370px]"
          }`}
        >
          {/* Left Editor / Full Summary / Full PDF Preview */}
          <div className="min-w-0">
            {activeTab === "evento" && (
              <EventoTab
                doc={doc}
                breakdown={breakdown}
                onChange={updateDoc}
                onOpenPresets={() => setPresetsOpen(true)}
                onStartBlank={handleStartBlank}
                onJumpToCustom={() => setActiveTab("a_medida")}
              />
            )}
            {activeTab === "a_medida" && (
              <CustomBuilderTab
                doc={doc}
                breakdown={breakdown}
                onChange={updateDoc}
              />
            )}
            {activeTab === "menu" && (
              <MenuTab doc={doc} breakdown={breakdown} onChange={updateDoc} />
            )}
            {activeTab === "extras" && (
              <ExtrasTab
                doc={doc}
                breakdown={breakdown}
                onChange={updateDoc}
                onJumpToCustom={() => setActiveTab("a_medida")}
              />
            )}
            {activeTab === "tarifas" && (
              <TarifasTab doc={doc} breakdown={breakdown} onChange={updateDoc} />
            )}
            {activeTab === "resumen" && (
              <SummaryPanel
                doc={doc}
                breakdown={breakdown}
                mode="full"
                isExportingPdf={isExportingPdf}
                onExportPdf={handleExportPdf}
                onOpenPdfPreview={() => setActiveTab("vista_pdf")}
                onOpenJsonExport={() =>
                  setJsonModal({ open: true, mode: "export" })
                }
                onOpenJsonImport={() =>
                  setJsonModal({ open: true, mode: "import" })
                }
                onCopyWhatsApp={handleCopyWhatsApp}
                onToggleBarQuick={handleToggleBarQuick}
                onJumpToCustom={() => setActiveTab("a_medida")}
                onOpenPresets={() => setPresetsOpen(true)}
              />
            )}
            {activeTab === "vista_pdf" && (
              <PdfPreviewPanel
                doc={doc}
                breakdown={breakdown}
                mode="full"
                isExportingPdf={isExportingPdf}
                onExportPdf={handleExportPdf}
                onChange={updateDoc}
              />
            )}
          </div>

          {/* Sticky Desktop Sidebar Summary / Live PDF Preview */}
          <aside
            className={`hidden lg:sticky lg:block ${
              embedded ? "lg:top-[156px]" : "lg:top-[116px]"
            }`}
          >
            {activeTab !== "vista_pdf" && (
              <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-brand-charcoal/12 bg-white p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setSidebarMode("resumen")}
                  className={`inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
                    sidebarMode === "resumen"
                      ? "bg-brand-charcoal text-brand-gold shadow-xs"
                      : "text-brand-charcoal/70 hover:bg-brand-cream/60"
                  }`}
                >
                  <IconFileText className="size-3.5" />
                  <span>Resumen</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarMode("pdf")}
                  className={`inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
                    sidebarMode === "pdf"
                      ? "bg-brand-charcoal text-brand-gold shadow-xs"
                      : "text-brand-charcoal/70 hover:bg-brand-cream/60"
                  }`}
                >
                  <IconEye className="size-3.5" />
                  <span>Vista PDF en vivo</span>
                </button>
              </div>
            )}

            {activeTab !== "vista_pdf" && sidebarMode === "pdf" ? (
              <PdfPreviewPanel
                doc={doc}
                breakdown={breakdown}
                mode="sidebar"
                isExportingPdf={isExportingPdf}
                onExportPdf={handleExportPdf}
                onExpandFull={() => setActiveTab("vista_pdf")}
              />
            ) : (
              <SummaryPanel
                doc={doc}
                breakdown={breakdown}
                mode="sidebar"
                isExportingPdf={isExportingPdf}
                onExportPdf={handleExportPdf}
                onOpenPdfPreview={
                  activeTab === "vista_pdf"
                    ? undefined
                    : () => setSidebarMode("pdf")
                }
                onOpenJsonExport={() =>
                  setJsonModal({ open: true, mode: "export" })
                }
                onOpenJsonImport={() =>
                  setJsonModal({ open: true, mode: "import" })
                }
                onCopyWhatsApp={handleCopyWhatsApp}
                onToggleBarQuick={handleToggleBarQuick}
                onJumpToCustom={() => setActiveTab("a_medida")}
                onOpenPresets={() => setPresetsOpen(true)}
              />
            )}
          </aside>
        </div>
      </main>

      {/* Sticky Mobile Bottom Bar */}
      <div className="cotizador-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-brand-gold/30 bg-brand-charcoal px-3 pt-2.5 text-brand-cream shadow-[0_-8px_24px_rgba(45,32,23,0.28)] lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
              {doc.commercial.includeIva ? "Total c/ IVA" : "Total Neto"} ·{" "}
              {doc.event.pax} PAX
            </p>
            <div className="flex items-baseline gap-2">
              <span className="cotizador-tabular text-lg font-extrabold text-white">
                {formatClp(breakdown.total)}
              </span>
              <span className="cotizador-tabular truncate text-[11px] text-brand-cream/70">
                {formatClp(
                  doc.commercial.includeIva
                    ? breakdown.totalPerPax
                    : breakdown.pricePerPax
                )}
                /pax
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {embedded && (
              <button
                type="button"
                onClick={() => void handleSaveToCrm(false)}
                disabled={isSavingCrm}
                className="min-h-10 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white disabled:opacity-60"
              >
                {isSavingCrm ? "..." : "Guardar"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab("resumen")}
              className="min-h-10 rounded-xl border border-brand-cream/25 bg-white/10 px-3 text-xs font-bold text-brand-cream"
            >
              Resumen
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-brand-gold px-3.5 text-xs font-bold text-brand-charcoal disabled:opacity-60"
            >
              <IconFileText className="size-3.5" />
              <span>{isExportingPdf ? "..." : "PDF"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {jsonModal.open && (
        <JsonModal
          key={jsonModal.mode}
          open={jsonModal.open}
          initialMode={jsonModal.mode}
          doc={doc}
          onClose={() => setJsonModal((prev) => ({ ...prev, open: false }))}
          onLoadQuote={handleLoadJson}
        />
      )}
      {presetsOpen && (
        <PresetsModal
          open={presetsOpen}
          onClose={() => setPresetsOpen(false)}
          onSelect={handleSelectPreset}
        />
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 top-36 z-50 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 rounded-xl px-4 py-2.5 text-center text-xs font-bold shadow-xl ${
            toast.tone === "error"
              ? "bg-red-700 text-white"
              : toast.tone === "warn"
              ? "bg-amber-500 text-brand-charcoal"
              : "bg-brand-charcoal text-brand-gold ring-1 ring-brand-gold/50"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export function CotizadorCrmApp({
  initialQuoteDbId,
  initialDealId,
  initialDeals,
  initialQuote,
  initialDeal,
}: {
  initialQuoteDbId?: number | null;
  initialDealId?: number | null;
  initialDeals?: CrmDealRow[];
  initialQuote?: CrmQuoteRow | null;
  initialDeal?: CrmDealRow | null;
}) {
  return (
    <CotizadorWorkspace
      embedded
      initialQuoteDbId={initialQuoteDbId ?? null}
      initialDealId={initialDealId ?? null}
      initialDeals={initialDeals}
      initialQuote={initialQuote ?? null}
      initialDeal={initialDeal ?? null}
    />
  );
}

export default function CotizadorApp() {
  return (
    <LoginGate>
      {({ logout }) => <CotizadorWorkspace logout={logout} />}
    </LoginGate>
  );
}
