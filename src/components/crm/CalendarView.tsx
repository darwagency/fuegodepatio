"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  DEAL_STAGE_MAP,
  formatClp,
  formatShortDateEs,
} from "@/lib/crm/constants";
import { DemoBadge, StageBadge } from "./CrmBadges";
import {
  IconAlertTriangle,
  IconChevronLeft,
  IconChevronRight,
  IconFlame,
  IconPlus,
} from "./CrmIcons";
import DealFormModal from "./DealFormModal";
import type { CrmDealRow } from "./types";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function toMonthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function parseMonthCursor(monthKey?: string): Date {
  if (monthKey && /^\d{4}-\d{2}$/.test(monthKey)) {
    const [y, m] = monthKey.split("-").map(Number);
    return new Date(y, m - 1, 1);
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export default function CalendarView({
  initialDeals,
  initialMonth,
}: {
  initialDeals?: CrmDealRow[];
  initialMonth?: string;
}) {
  const [cursor, setCursor] = useState(() => parseMonthCursor(initialMonth));
  const [deals, setDeals] = useState<CrmDealRow[]>(initialDeals ?? []);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(!initialDeals);
  const [newDealOpen, setNewDealOpen] = useState(false);

  const monthKey = toMonthKey(cursor);
  const loadedMonthRef = useRef<string | null>(
    initialDeals !== undefined && initialMonth ? initialMonth : null
  );

  const monthLabel = new Intl.DateTimeFormat("es-CL", {
    month: "long",
    year: "numeric",
  }).format(cursor);

  const loadMonth = useCallback(async () => {
    setLoading(true);
    try {
      const dealsRes = await fetch(`/api/crm/deals?month=${monthKey}`, {
        cache: "no-store",
      });
      if (dealsRes.ok) {
        const j = await dealsRes.json();
        setDeals(j.deals || []);
        loadedMonthRef.current = monthKey;
      }
    } finally {
      setLoading(false);
    }
  }, [monthKey]);

  useEffect(() => {
    if (loadedMonthRef.current === monthKey) return;
    const t = window.setTimeout(() => void loadMonth(), 0);
    return () => window.clearTimeout(t);
  }, [loadMonth, monthKey]);

  const byDate = useMemo(() => {
    const map = new Map<string, CrmDealRow[]>();
    for (const d of deals) {
      if (!d.eventDate) continue;
      const key = String(d.eventDate).slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(d);
      map.set(key, list);
    }
    return map;
  }, [deals]);

  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Monday = 0 ... Sunday = 6
    const startOffset = (first.getDay() + 6) % 7;
    const arr: Array<{ dateKey: string | null; day: number | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      arr.push({ dateKey: null, day: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(
        day
      ).padStart(2, "0")}`;
      arr.push({ dateKey, day });
    }
    while (arr.length % 7 !== 0) {
      arr.push({ dateKey: null, day: null });
    }
    return arr;
  }, [cursor]);

  const selectedDeals = selectedDate ? byDate.get(selectedDate) ?? [] : deals;
  const activeSelectedCount = selectedDeals.filter(
    (d) => d.stage !== "perdido"
  ).length;
  const todayKey = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-ochre">
            Agenda Operativa
          </p>
          <h1 className="crm-display mt-1 text-2xl font-bold text-brand-charcoal sm:text-3xl">
            Calendario de Eventos
          </h1>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            Visualiza disponibilidad, fechas con múltiples eventos y requerimientos de carne y equipo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNewDealOpen(true)}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-gold px-4 text-xs font-bold text-brand-charcoal shadow-sm"
        >
          <IconPlus className="size-4" />
          <span>Agendar Evento</span>
        </button>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between rounded-2xl border border-brand-charcoal/10 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedDate(null);
              setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1));
            }}
            aria-label="Mes anterior"
            className="inline-flex size-9 items-center justify-center rounded-xl border border-brand-charcoal/15 hover:bg-brand-cream"
          >
            <IconChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setSelectedDate(null);
              setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
            className="min-h-9 rounded-xl border border-brand-charcoal/15 px-3 text-xs font-bold hover:bg-brand-cream"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedDate(null);
              setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1));
            }}
            aria-label="Mes siguiente"
            className="inline-flex size-9 items-center justify-center rounded-xl border border-brand-charcoal/15 hover:bg-brand-cream"
          >
            <IconChevronRight className="size-4" />
          </button>
        </div>

        <p className="crm-display text-lg font-bold capitalize text-brand-charcoal sm:text-xl">
          {monthLabel}
        </p>

        <span className="crm-tabular rounded-full bg-brand-cream px-3 py-1 text-xs font-bold text-brand-charcoal">
          {deals.length} evento(s)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Grid */}
        <div className="overflow-hidden rounded-2xl border border-brand-charcoal/10 bg-white shadow-sm">
          <div className="grid grid-cols-7 border-b border-brand-charcoal/10 bg-brand-cream/40">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-brand-charcoal/65"
              >
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {cells.map((cell, idx) => {
              if (!cell.dateKey || !cell.day) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[76px] border-b border-r border-brand-charcoal/6 bg-stone-50/45 sm:min-h-[98px]"
                  />
                );
              }
              const dayDeals = byDate.get(cell.dateKey) ?? [];
              const activeCount = dayDeals.filter(
                (d) => d.stage !== "perdido"
              ).length;
              const isSelected = selectedDate === cell.dateKey;
              const isToday = cell.dateKey === todayKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() =>
                    setSelectedDate(isSelected ? null : cell.dateKey)
                  }
                  className={`flex min-h-[76px] flex-col border-b border-r border-brand-charcoal/6 p-1.5 text-left transition sm:min-h-[98px] sm:p-2 ${
                    isSelected
                      ? "bg-brand-gold/20 ring-2 ring-inset ring-brand-gold"
                      : "hover:bg-brand-cream/40"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={`crm-tabular inline-flex size-6 items-center justify-center rounded-full text-xs font-bold ${
                        isToday
                          ? "bg-brand-charcoal text-brand-gold"
                          : "text-brand-charcoal/80"
                      }`}
                    >
                      {cell.day}
                    </span>
                    {activeCount >= 2 && (
                      <span
                        title="Múltiples eventos el mismo día"
                        className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-extrabold text-amber-900"
                      >
                        <IconAlertTriangle className="size-2.5" />
                        {activeCount}
                      </span>
                    )}
                  </div>

                  <div className="mt-1 space-y-1 w-full">
                    {dayDeals.slice(0, 2).map((d) => {
                      const st = DEAL_STAGE_MAP.get(d.stage);
                      return (
                        <div
                          key={d.id}
                          className="truncate rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: st?.dotColor || "#2D2017" }}
                        >
                          <span className="hidden sm:inline">{d.title}</span>
                          <span className="sm:hidden">{d.pax}p</span>
                        </div>
                      );
                    })}
                    {dayDeals.length > 2 && (
                      <span className="block text-[9px] font-bold text-brand-charcoal/60">
                        +{dayDeals.length - 2} más
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day / Month List */}
        <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="crm-heading font-bold text-brand-charcoal">
                {selectedDate
                  ? `Eventos del ${formatShortDateEs(selectedDate)}`
                  : `Eventos en ${monthLabel}`}
              </h2>
              {selectedDate && activeSelectedCount >= 2 && (
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
                  <IconAlertTriangle className="size-3.5" />
                  Alta carga: {activeSelectedCount} eventos activos este día
                </p>
              )}
            </div>
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="text-xs font-bold text-brand-ochre hover:underline"
              >
                Ver mes
              </button>
            )}
          </div>

          {loading ? (
            <p className="py-8 text-center text-xs text-brand-charcoal/55">
              Cargando agenda...
            </p>
          ) : selectedDeals.length === 0 ? (
            <p className="rounded-xl border border-dashed border-brand-charcoal/15 p-6 text-center text-xs text-brand-charcoal/60">
              No hay eventos programados para {selectedDate ? "esta fecha" : "este mes"}.
            </p>
          ) : (
            <div className="space-y-3">
              {selectedDeals.map((d) => (
                <Link
                  key={d.id}
                  href={`/crm/eventos/${d.id}`}
                  className="block rounded-xl border border-brand-charcoal/10 bg-brand-cream/25 p-3.5 transition hover:border-brand-gold"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-brand-charcoal">
                        {d.title}
                      </span>
                      {d.isDemo && <DemoBadge />}
                    </div>
                    <StageBadge stage={d.stage} />
                  </div>
                  <p className="mt-1 text-[11px] text-brand-charcoal/70">
                    {formatShortDateEs(d.eventDate)} · {d.clientName} ·{" "}
                    {d.comuna || "Por definir"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="crm-tabular font-bold text-brand-charcoal">
                      {d.pax} PAX
                    </span>
                    {d.meatTotalKg > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-white px-2 py-0.5 font-semibold ring-1 ring-brand-charcoal/10">
                        <IconFlame className="size-3 text-brand-gold" />
                        {d.meatTotalKg} kg
                      </span>
                    )}
                    {d.totalStaff > 0 && (
                      <span className="rounded bg-white px-2 py-0.5 font-semibold ring-1 ring-brand-charcoal/10">
                        {d.totalStaff} pers.
                      </span>
                    )}
                    <span className="crm-tabular ml-auto font-extrabold text-brand-charcoal">
                      {formatClp(d.estimatedValueClp)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {newDealOpen && (
        <DealFormModal
          open={newDealOpen}
          onClose={() => setNewDealOpen(false)}
          onSaved={() => void loadMonth()}
        />
      )}
    </div>
  );
}
