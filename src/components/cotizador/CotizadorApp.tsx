"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { calculateQuote } from "@/lib/cotizador/calculator";
import { exportQuoteToPdf } from "@/lib/cotizador/pdf";
import {
  buildWhatsAppSummary,
  createDefaultQuote,
  formatClp,
  parseAndValidateQuoteJson,
} from "@/lib/cotizador/schema";
import type { QuoteDocumentV1 } from "@/lib/cotizador/types";
import CustomBuilderTab from "./CustomBuilderTab";
import EventoTab from "./EventoTab";
import ExtrasTab from "./ExtrasTab";
import {
  IconCalendar,
  IconCode,
  IconFileText,
  IconLayers,
  IconListPlus,
  IconLogout,
  IconSliders,
  IconUtensils,
} from "./Icons";
import JsonModal from "./JsonModal";
import LoginGate from "./LoginGate";
import MenuTab from "./MenuTab";
import PresetsModal from "./PresetsModal";
import SummaryPanel from "./SummaryPanel";
import TarifasTab from "./TarifasTab";

const DRAFT_KEY = "fdp_cotizador_draft_v1";

type TabId =
  | "evento"
  | "a_medida"
  | "menu"
  | "extras"
  | "tarifas"
  | "resumen";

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

function CotizadorWorkspace({ logout }: { logout: () => void }) {
  const [doc, setDoc] = useState<QuoteDocumentV1>(loadInitialDraft);
  const [activeTab, setActiveTab] = useState<TabId>("evento");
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

  const showToast = (
    message: string,
    tone: "ok" | "warn" | "error" = "ok"
  ) => {
    setToast({ message, tone });
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Auto-save draft locally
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
    setDoc((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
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
    setActiveTab("resumen");
    if (warnings.length > 0) {
      showToast(`JSON cargado con ${warnings.length} aviso(s)`, "warn");
    } else {
      showToast("Cotización cargada desde JSON", "ok");
    }
  };

  const handleSelectPreset = (nextDoc: QuoteDocumentV1, label: string) => {
    setDoc(nextDoc);
    if (!nextDoc.meta.templateName) {
      setActiveTab("a_medida");
    }
    showToast(`Cargado: ${label}`, "ok");
  };

  const handleStartBlank = (blankDoc: QuoteDocumentV1) => {
    setDoc(blankDoc);
    showToast("Cotización en blanco lista (modo libre)", "ok");
  };

  return (
    <div className="cotizador-app flex min-h-[100svh] flex-col pb-24 lg:pb-10">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-brand-cream/10 bg-brand-charcoal text-brand-cream shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Image
              src="/brand/isotipo-fogata.png"
              alt="Fuego de Patio"
              width={36}
              height={36}
              className="size-8 shrink-0 object-contain sm:size-9"
            />
            <div className="min-w-0">
              <p className="ctz-display truncate text-base font-bold leading-tight text-brand-cream sm:text-lg">
                Cotizador Interno
              </p>
              <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
                {doc.meta.quoteId} · v{doc.meta.version} ·{" "}
                {doc.format === "libre" ? "Modo libre" : "Catálogo"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
            <button
              type="button"
              onClick={logout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="inline-flex size-9 items-center justify-center rounded-xl border border-brand-cream/15 text-brand-cream/80 transition hover:bg-white/10 hover:text-brand-gold"
            >
              <IconLogout className="size-4" />
            </button>
          </div>
        </div>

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
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 sm:px-6 sm:py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start">
          {/* Left Editor / Full Summary */}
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
          </div>

          {/* Sticky Desktop Sidebar Summary */}
          <aside className="hidden lg:sticky lg:top-[116px] lg:block">
            <SummaryPanel
              doc={doc}
              breakdown={breakdown}
              mode="sidebar"
              isExportingPdf={isExportingPdf}
              onExportPdf={handleExportPdf}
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
          </aside>
        </div>
      </main>

      {/* Sticky Mobile Bottom Bar */}
      <div className="cotizador-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-brand-gold/30 bg-brand-charcoal px-3 pt-2.5 text-brand-cream shadow-[0_-8px_24px_rgba(45,32,23,0.28)] lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
              {doc.commercial.includeIva ? "Total c/ IVA" : "Total Neto"} · {doc.event.pax} PAX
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
      <PresetsModal
        open={presetsOpen}
        onClose={() => setPresetsOpen(false)}
        onSelect={handleSelectPreset}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 top-28 z-50 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 rounded-xl px-4 py-2.5 text-center text-xs font-bold shadow-xl ${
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

export default function CotizadorApp() {
  return (
    <LoginGate>
      {({ logout }) => <CotizadorWorkspace logout={logout} />}
    </LoginGate>
  );
}
