"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DEAL_STAGES,
  EVENT_TYPE_OPTIONS,
  buildDirectWhatsAppUrl,
  formatClp,
  formatShortDateEs,
  getDealEventTypeLabel,
  type DealStage,
} from "@/lib/crm/constants";
import { DemoBadge, PriorityBadge, StageBadge } from "./CrmBadges";
import {
  IconCalculator,
  IconFlame,
  IconPlus,
  IconSearch,
  IconWhatsApp,
} from "./CrmIcons";
import DealFormModal from "./DealFormModal";
import type { CrmDealRow } from "./types";

export default function PipelineView({
  initialDeals,
}: {
  initialDeals?: CrmDealRow[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStage = (searchParams.get("stage") || "todos") as DealStage | "todos";

  const [deals, setDeals] = useState<CrmDealRow[]>(initialDeals ?? []);
  const [loading, setLoading] = useState(!initialDeals);
  const [search, setSearch] = useState("");
  const [eventTypeFilter, setEventTypeFilter] = useState("todos");
  const [stageFilter, setStageFilter] = useState<string>(initialStage);
  const [viewMode, setViewMode] = useState<"kanban" | "tabla">("kanban");
  const [newDealModal, setNewDealModal] = useState<{
    open: boolean;
    defaultStage: DealStage;
  }>({ open: false, defaultStage: "nuevo_lead" });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const dealsRes = await fetch("/api/crm/deals", { cache: "no-store" });
      if (dealsRes.ok) {
        const j = await dealsRes.json();
        setDeals(j.deals || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialDeals !== undefined) return;
    const t = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(t);
  }, [initialDeals, loadData]);

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deals.filter((d) => {
      if (eventTypeFilter !== "todos" && d.eventType !== eventTypeFilter) {
        return false;
      }
      if (
        viewMode === "tabla" &&
        stageFilter !== "todos" &&
        d.stage !== stageFilter
      ) {
        return false;
      }
      if (q) {
        const hay =
          `${d.title} ${d.clientName} ${d.clientCompany} ${d.comuna} ${d.venueName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deals, eventTypeFilter, search, stageFilter, viewMode]);

  const handleStageChange = async (dealId: number, nextStage: DealStage) => {
    setDeals((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, stage: nextStage } : d))
    );
    const res = await fetch(`/api/crm/deals/${dealId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: nextStage }),
    });
    if (!res.ok) {
      void loadData();
    } else {
      router.refresh();
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-ochre">
            Gestión Comercial
          </p>
          <h1 className="crm-display mt-1 text-2xl font-bold text-brand-charcoal sm:text-3xl">
            Pipeline de Eventos
          </h1>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            Mueve oportunidades desde Nuevo Lead hasta Producción y cierre.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setNewDealModal({ open: true, defaultStage: "nuevo_lead" })
          }
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-gold px-4 text-xs font-bold text-brand-charcoal shadow-sm transition hover:brightness-95"
        >
          <IconPlus className="size-4" />
          <span>Nuevo Lead / Evento</span>
        </button>
      </div>

      {/* Filters & View Switch */}
      <div className="flex flex-col gap-3 rounded-2xl border border-brand-charcoal/10 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-charcoal/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar evento, cliente, comuna o venue..."
            className="min-h-10 w-full rounded-xl border border-brand-charcoal/15 bg-brand-cream/25 pl-9 pr-3 text-sm focus:border-brand-gold focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={eventTypeFilter}
          onChange={(e) => setEventTypeFilter(e.target.value)}
          aria-label="Filtrar por tipo de evento"
          className="min-h-10 rounded-xl border border-brand-charcoal/15 bg-white px-3 text-xs font-semibold text-brand-charcoal focus:border-brand-gold focus:outline-none"
        >
          <option value="todos">Todos los tipos</option>
          {EVENT_TYPE_OPTIONS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>

        {viewMode === "tabla" && (
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            aria-label="Filtrar por etapa"
            className="min-h-10 rounded-xl border border-brand-charcoal/15 bg-white px-3 text-xs font-semibold text-brand-charcoal focus:border-brand-gold focus:outline-none"
          >
            <option value="todos">Todas las etapas</option>
            {DEAL_STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        )}

        <div className="inline-flex shrink-0 rounded-xl border border-brand-charcoal/15 bg-brand-cream/35 p-0.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`rounded-lg px-3 py-1.5 transition ${
              viewMode === "kanban"
                ? "bg-brand-charcoal text-brand-cream"
                : "text-brand-charcoal/70"
            }`}
          >
            Kanban
          </button>
          <button
            type="button"
            onClick={() => setViewMode("tabla")}
            className={`rounded-lg px-3 py-1.5 transition ${
              viewMode === "tabla"
                ? "bg-brand-charcoal text-brand-cream"
                : "text-brand-charcoal/70"
            }`}
          >
            Tabla
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : viewMode === "kanban" ? (
        <div className="crm-kanban-scroll flex gap-4 overflow-x-auto pb-4">
          {DEAL_STAGES.map((stage) => {
            const colDeals = filteredDeals.filter((d) => d.stage === stage.id);
            const colTotal = colDeals.reduce(
              (acc, d) => acc + d.estimatedValueClp,
              0
            );
            return (
              <div
                key={stage.id}
                className="flex w-[290px] shrink-0 flex-col rounded-2xl border border-brand-charcoal/10 bg-[#F4ECDC]/75"
              >
                <div className="flex items-center justify-between gap-2 border-b border-brand-charcoal/10 px-3.5 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: stage.dotColor }}
                      />
                      <h2 className="crm-heading truncate text-sm font-bold text-brand-charcoal">
                        {stage.label}
                      </h2>
                      <span className="crm-tabular rounded-full bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-brand-charcoal shadow-xs">
                        {colDeals.length}
                      </span>
                    </div>
                    <p className="crm-tabular mt-0.5 text-[11px] font-semibold text-brand-charcoal/60">
                      {formatClp(colTotal)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setNewDealModal({ open: true, defaultStage: stage.id })
                    }
                    title={`Agregar en ${stage.label}`}
                    aria-label={`Agregar evento en ${stage.label}`}
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-brand-charcoal/70 shadow-xs transition hover:bg-brand-gold hover:text-brand-charcoal"
                  >
                    <IconPlus className="size-3.5" />
                  </button>
                </div>

                <div className="flex-1 space-y-2.5 p-2.5">
                  {colDeals.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-brand-charcoal/15 px-3 py-6 text-center text-[11px] text-brand-charcoal/45">
                      Sin eventos
                    </div>
                  ) : (
                    colDeals.map((deal) => (
                      <div
                        key={deal.id}
                        className="rounded-xl border border-brand-charcoal/10 bg-white p-3.5 shadow-xs transition hover:border-brand-gold"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <Link
                              href={`/crm/eventos/${deal.id}`}
                              className="text-xs font-bold leading-snug text-brand-charcoal hover:text-brand-ochre hover:underline"
                            >
                              {deal.title}
                            </Link>
                            {deal.isDemo && <DemoBadge />}
                          </div>
                          <PriorityBadge priority={deal.priority} />
                        </div>

                        <p className="mt-1 truncate text-[11px] text-brand-charcoal/70">
                          {deal.clientName}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-brand-charcoal/75">
                          <span>📅 {formatShortDateEs(deal.eventDate)}</span>
                          <span className="crm-tabular font-semibold">
                            {deal.pax} PAX
                          </span>
                        </div>

                        {(deal.comuna || deal.meatTotalKg > 0) && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-brand-charcoal/65">
                            {deal.comuna && (
                              <span className="rounded bg-brand-cream/70 px-1.5 py-0.5 font-medium">
                                {deal.comuna}
                              </span>
                            )}
                            {deal.meatTotalKg > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-brand-cream/70 px-1.5 py-0.5 font-semibold">
                                <IconFlame className="size-2.5 text-brand-gold" />
                                {deal.meatTotalKg} kg
                              </span>
                            )}
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between border-t border-brand-charcoal/8 pt-2.5">
                          <span className="crm-tabular text-xs font-extrabold text-brand-charcoal">
                            {deal.estimatedValueClp > 0
                              ? formatClp(deal.estimatedValueClp)
                              : "Sin cotizar"}
                          </span>
                          <div className="flex items-center gap-1">
                            {deal.clientPhone && (
                              <a
                                href={buildDirectWhatsAppUrl(deal.clientPhone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`WhatsApp ${deal.clientName}`}
                                className="inline-flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              >
                                <IconWhatsApp className="size-3.5" />
                              </a>
                            )}
                            <Link
                              href={
                                deal.latestQuoteId
                                  ? `/crm/cotizador?quoteId=${deal.latestQuoteId}`
                                  : `/crm/cotizador?dealId=${deal.id}`
                              }
                              title="Abrir en cotizador"
                              aria-label="Abrir en cotizador"
                              className="inline-flex size-7 items-center justify-center rounded-lg bg-brand-gold/25 text-brand-charcoal hover:bg-brand-gold"
                            >
                              <IconCalculator className="size-3.5" />
                            </Link>
                          </div>
                        </div>

                        <select
                          value={deal.stage}
                          onChange={(e) =>
                            void handleStageChange(
                              deal.id,
                              e.target.value as DealStage
                            )
                          }
                          aria-label={`Cambiar etapa de ${deal.title}`}
                          className="mt-2 w-full rounded-lg border border-brand-charcoal/12 bg-brand-cream/30 px-2 py-1 text-[11px] font-semibold text-brand-charcoal focus:border-brand-gold focus:outline-none"
                        >
                          {DEAL_STAGES.map((s) => (
                            <option key={s.id} value={s.id}>
                              Etapa: {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-brand-charcoal/10 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-brand-charcoal/10 bg-brand-cream/40 text-[11px] font-bold uppercase tracking-wider text-brand-charcoal/70">
                <tr>
                  <th className="px-4 py-3">Evento / Cliente</th>
                  <th className="px-4 py-3">Etapa</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3 text-right">PAX</th>
                  <th className="px-4 py-3 text-right">Valor Est.</th>
                  <th className="px-4 py-3 text-right">Pagado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-charcoal/8">
                {filteredDeals.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-brand-charcoal/55"
                    >
                      No hay eventos que coincidan con el filtro.
                    </td>
                  </tr>
                ) : (
                  filteredDeals.map((d) => (
                    <tr key={d.id} className="hover:bg-brand-cream/20">
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/crm/eventos/${d.id}`}
                            className="font-bold text-brand-charcoal hover:text-brand-ochre hover:underline"
                          >
                            {d.title}
                          </Link>
                          {d.isDemo && <DemoBadge />}
                        </div>
                        <p className="text-[11px] text-brand-charcoal/65">
                          {d.clientName} · {d.comuna || "Sin comuna"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StageBadge stage={d.stage} />
                      </td>
                      <td className="px-4 py-3 text-brand-charcoal/80">
                        {getDealEventTypeLabel(d.eventType, d.eventTypeCustom)}
                      </td>
                      <td className="px-4 py-3 text-brand-charcoal/80 whitespace-nowrap">
                        {formatShortDateEs(d.eventDate)}
                      </td>
                      <td className="crm-tabular px-4 py-3 text-right font-semibold">
                        {d.pax}
                      </td>
                      <td className="crm-tabular px-4 py-3 text-right font-bold text-brand-charcoal">
                        {formatClp(d.estimatedValueClp)}
                      </td>
                      <td className="crm-tabular px-4 py-3 text-right font-semibold text-emerald-700">
                        {formatClp(d.paidClp)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Link
                          href={`/crm/eventos/${d.id}`}
                          className="rounded-lg border border-brand-charcoal/15 px-2.5 py-1 text-[11px] font-bold hover:bg-brand-cream"
                        >
                          Ver
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {newDealModal.open && (
        <DealFormModal
          open={newDealModal.open}
          defaultStage={newDealModal.defaultStage}
          onClose={() =>
            setNewDealModal({ open: false, defaultStage: "nuevo_lead" })
          }
          onSaved={() => {
            void loadData();
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
