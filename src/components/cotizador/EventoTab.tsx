"use client";

import React from "react";
import { FORMAT_CATALOG } from "@/lib/cotizador/catalog";
import { formatClp } from "@/lib/cotizador/schema";
import type {
  EventType,
  QuoteBreakdown,
  QuoteDocumentV1,
  QuoteFormat,
  QuoteStatus,
  SalesChannel,
} from "@/lib/cotizador/types";
import { IconMinus, IconPlus, IconSparkles } from "./Icons";

interface EventoTabProps {
  doc: QuoteDocumentV1;
  breakdown: QuoteBreakdown;
  onChange: (updater: (prev: QuoteDocumentV1) => QuoteDocumentV1) => void;
  onOpenPresets: () => void;
}

const PAX_QUICK_VALUES = [30, 40, 60, 70, 100, 120, 150];

const EVENT_TYPES: Array<{ id: EventType; label: string }> = [
  { id: "matrimonio", label: "Matrimonio" },
  { id: "cumpleanos", label: "Cumpleaños" },
  { id: "corporativo", label: "Corporativo / Sindicato" },
  { id: "celebracion", label: "Celebración Familiar" },
  { id: "otro", label: "Otro evento" },
];

const STATUS_OPTIONS: Array<{ id: QuoteStatus; label: string }> = [
  { id: "borrador", label: "Borrador" },
  { id: "enviada", label: "Enviada" },
  { id: "aprobada", label: "Aprobada" },
];

export default function EventoTab({
  doc,
  breakdown,
  onChange,
  onOpenPresets,
}: EventoTabProps) {
  const updatePax = (nextPax: number) => {
    const safe = Math.max(1, Math.min(5000, Math.round(nextPax || 1)));
    onChange((prev) => ({
      ...prev,
      event: { ...prev.event, pax: safe },
    }));
  };

  const selectFormat = (formatId: QuoteFormat) => {
    const def = FORMAT_CATALOG.find((f) => f.id === formatId);
    onChange((prev) => ({
      ...prev,
      format: formatId,
      menu: {
        ...prev.menu,
        tableware: def?.defaultTableware ?? prev.menu.tableware,
        mesonCampestre: formatId === "piqueo_parrilla" ? true : formatId === "coctel_malon" ? false : prev.menu.mesonCampestre,
        cocktail:
          formatId === "coctel_malon"
            ? { ...prev.menu.cocktail, enabled: true, mode: "fixed_total" }
            : { ...prev.menu.cocktail, mode: "per_pax" },
      },
    }));
  };

  const selectChannel = (channel: SalesChannel) => {
    onChange((prev) => ({
      ...prev,
      event: { ...prev.event, channel },
      commercial: {
        ...prev.commercial,
        matrimoniosClDiscount: channel === "matrimonios_cl",
      },
    }));
  };

  return (
    <div className="space-y-5">
      {/* Quick Presets Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-brand-gold/40 bg-brand-charcoal p-4 text-brand-cream sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-brand-gold">
            Plantilla activa
          </p>
          <p className="mt-0.5 text-sm font-semibold">
            {doc.meta.templateName || "Cotización personalizada"}
          </p>
          <p className="text-xs text-brand-cream/70">
            Parte de un caso real calibrado (Scarlet Pino, Daniela, Leo, Malón) o empieza en blanco.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPresets}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-gold px-4 text-sm font-bold text-brand-charcoal transition hover:brightness-95 active:scale-[0.99]"
        >
          <IconSparkles className="size-4" />
          <span>Cambiar plantilla</span>
        </button>
      </div>

      {/* Format Selector */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="ctz-heading font-bold text-brand-charcoal">Formato Base</h2>
          <span className="rounded-full bg-brand-cream px-2.5 py-1 text-[11px] font-bold text-brand-charcoal/80">
            Paso 1 de 4
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {FORMAT_CATALOG.map((fmt) => {
            const active = doc.format === fmt.id;
            const unitPrice = doc.pricing.basePricePerPax[fmt.id];
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => selectFormat(fmt.id)}
                className={`flex flex-col rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? "border-brand-gold bg-brand-cream/70 ring-2 ring-brand-gold/40"
                    : "border-brand-charcoal/12 bg-white hover:border-brand-gold/60 hover:bg-brand-cream/25"
                }`}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <span className="rounded-full bg-brand-charcoal px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-gold">
                    {fmt.badge}
                  </span>
                  {active && (
                    <span className="text-[11px] font-bold text-brand-charcoal">
                      Activo
                    </span>
                  )}
                </div>
                <span className="mt-2.5 text-sm font-bold text-brand-charcoal">
                  {fmt.name}
                </span>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-brand-charcoal/70">
                  {fmt.description}
                </p>
                <p className="cotizador-tabular mt-3 text-xs font-extrabold text-brand-charcoal">
                  {fmt.id === "coctel_malon"
                    ? `${formatClp(doc.pricing.bocadoUnitPrice)} / bocado`
                    : `${formatClp(unitPrice)} / PAX base`}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* PAX Stepper */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Cantidad de Invitados (PAX)
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              Actualiza precios, kg de carne, bocados y personal automáticamente.
            </p>
          </div>
          <div className="rounded-xl bg-brand-charcoal px-3 py-1.5 text-right text-brand-cream">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
              Factor escala
            </span>
            <span className="cotizador-tabular text-sm font-bold">
              ×{breakdown.scaleFactor.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => updatePax(doc.event.pax - 10)}
            className="flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-brand-charcoal/15 bg-brand-cream/40 text-xs font-bold text-brand-charcoal transition hover:bg-brand-cream active:scale-95"
            aria-label="Restar 10 invitados"
          >
            -10
          </button>
          <button
            type="button"
            onClick={() => updatePax(doc.event.pax - 5)}
            className="flex min-h-12 min-w-11 items-center justify-center rounded-xl border border-brand-charcoal/15 bg-brand-cream/40 text-brand-charcoal transition hover:bg-brand-cream active:scale-95"
            aria-label="Restar 5 invitados"
          >
            <IconMinus className="size-4" />
          </button>
          <div className="relative flex-1">
            <input
              id="ctz-pax-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={5000}
              value={doc.event.pax}
              onChange={(e) => updatePax(Number(e.target.value))}
              aria-label="Cantidad de invitados"
              className="cotizador-tabular min-h-12 w-full rounded-xl border-2 border-brand-gold bg-white px-3 text-center text-xl font-extrabold text-brand-charcoal focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-brand-charcoal/45">
              PAX
            </span>
          </div>
          <button
            type="button"
            onClick={() => updatePax(doc.event.pax + 5)}
            className="flex min-h-12 min-w-11 items-center justify-center rounded-xl border border-brand-charcoal/15 bg-brand-cream/40 text-brand-charcoal transition hover:bg-brand-cream active:scale-95"
            aria-label="Sumar 5 invitados"
          >
            <IconPlus className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => updatePax(doc.event.pax + 10)}
            className="flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-brand-charcoal/15 bg-brand-cream/40 text-xs font-bold text-brand-charcoal transition hover:bg-brand-cream active:scale-95"
            aria-label="Sumar 10 invitados"
          >
            +10
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {PAX_QUICK_VALUES.map((val) => {
            const active = doc.event.pax === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => updatePax(val)}
                className={`cotizador-tabular min-h-9 rounded-full px-3.5 text-xs font-bold transition ${
                  active
                    ? "bg-brand-charcoal text-brand-gold"
                    : "border border-brand-charcoal/15 bg-brand-cream/35 text-brand-charcoal/80 hover:bg-brand-cream"
                }`}
              >
                {val}
              </button>
            );
          })}
          <span className="ml-auto text-xs font-medium text-brand-charcoal/65">
            {breakdown.scaleLabel}
          </span>
        </div>
      </section>

      {/* Client & Event Details */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="ctz-heading mb-4 font-bold text-brand-charcoal">
          Datos del Cliente y Evento
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="ctz-client" className="text-xs font-semibold text-brand-charcoal/75">
              Nombre del cliente / novios
            </label>
            <input
              id="ctz-client"
              type="text"
              value={doc.event.clientName}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  event: { ...prev.event, clientName: e.target.value },
                }))
              }
              placeholder="Ej: Valentina & Tomás"
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3.5 text-sm focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ctz-title" className="text-xs font-semibold text-brand-charcoal/75">
              Título de la propuesta
            </label>
            <input
              id="ctz-title"
              type="text"
              value={doc.event.eventTitle}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  event: { ...prev.event, eventTitle: e.target.value },
                }))
              }
              placeholder="Ej: Matrimonio Almuerzo Criollo"
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3.5 text-sm focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ctz-event-type" className="text-xs font-semibold text-brand-charcoal/75">
              Tipo de evento
            </label>
            <select
              id="ctz-event-type"
              value={doc.event.eventType}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  event: { ...prev.event, eventType: e.target.value as EventType },
                }))
              }
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 bg-white px-3.5 text-sm focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="ctz-date" className="text-xs font-semibold text-brand-charcoal/75">
              Fecha del evento
            </label>
            <input
              id="ctz-date"
              type="date"
              value={doc.event.date}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  event: { ...prev.event, date: e.target.value },
                }))
              }
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3.5 text-sm focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ctz-location" className="text-xs font-semibold text-brand-charcoal/75">
              Comuna / Lugar
            </label>
            <input
              id="ctz-location"
              type="text"
              value={doc.event.location}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  event: { ...prev.event, location: e.target.value },
                }))
              }
              placeholder="Ej: Concepción / Santa Juana"
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3.5 text-sm focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ctz-time" className="text-xs font-semibold text-brand-charcoal/75">
              Horario / Duración
            </label>
            <input
              id="ctz-time"
              type="text"
              value={doc.event.timeRange}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  event: { ...prev.event, timeRange: e.target.value },
                }))
              }
              placeholder="Ej: 18:00 a 22:00 hrs"
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3.5 text-sm focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ctz-phone" className="text-xs font-semibold text-brand-charcoal/75">
              Teléfono / WhatsApp cliente
            </label>
            <input
              id="ctz-phone"
              type="tel"
              value={doc.event.contactPhone}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  event: { ...prev.event, contactPhone: e.target.value },
                }))
              }
              placeholder="+56 9 ..."
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3.5 text-sm focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ctz-email" className="text-xs font-semibold text-brand-charcoal/75">
              Correo cliente (opcional)
            </label>
            <input
              id="ctz-email"
              type="email"
              value={doc.event.contactEmail}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  event: { ...prev.event, contactEmail: e.target.value },
                }))
              }
              placeholder="cliente@correo.cl"
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3.5 text-sm focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
            />
          </div>
        </div>

        {/* Channel */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-brand-charcoal/75">
            Canal de contacto
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => selectChannel("directo")}
              className={`min-h-11 rounded-xl border px-3 text-sm font-semibold transition ${
                doc.event.channel === "directo"
                  ? "border-brand-charcoal bg-brand-charcoal text-brand-cream"
                  : "border-brand-charcoal/15 bg-brand-cream/25 text-brand-charcoal hover:bg-brand-cream"
              }`}
            >
              Contacto Directo
            </button>
            <button
              type="button"
              onClick={() => selectChannel("matrimonios_cl")}
              className={`min-h-11 rounded-xl border px-3 text-sm font-semibold transition ${
                doc.event.channel === "matrimonios_cl"
                  ? "border-brand-gold bg-brand-gold text-brand-charcoal"
                  : "border-brand-charcoal/15 bg-brand-cream/25 text-brand-charcoal hover:bg-brand-cream"
              }`}
            >
              Matrimonios.cl (-3%)
            </button>
          </div>
        </div>

        {/* Folio / Version / Status */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="space-y-1">
            <label htmlFor="ctz-folio" className="text-xs font-semibold text-brand-charcoal/75">
              Folio
            </label>
            <input
              id="ctz-folio"
              type="text"
              value={doc.meta.quoteId}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  meta: { ...prev.meta, quoteId: e.target.value },
                }))
              }
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm focus:border-brand-gold focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ctz-version" className="text-xs font-semibold text-brand-charcoal/75">
              Versión
            </label>
            <input
              id="ctz-version"
              type="number"
              min={1}
              value={doc.meta.version}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  meta: {
                    ...prev.meta,
                    version: Math.max(1, Math.round(Number(e.target.value) || 1)),
                  },
                }))
              }
              className="cotizador-tabular min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm focus:border-brand-gold focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="ctz-status" className="text-xs font-semibold text-brand-charcoal/75">
              Estado
            </label>
            <select
              id="ctz-status"
              value={doc.meta.status}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  meta: { ...prev.meta, status: e.target.value as QuoteStatus },
                }))
              }
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 bg-white px-3 text-sm focus:border-brand-gold focus:outline-none"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="ctz-season" className="text-xs font-semibold text-brand-charcoal/75">
              Temporada
            </label>
            <input
              id="ctz-season"
              type="text"
              value={doc.event.season}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  event: { ...prev.event, season: e.target.value },
                }))
              }
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm focus:border-brand-gold focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 space-y-1">
          <label htmlFor="ctz-notes" className="text-xs font-semibold text-brand-charcoal/75">
            Notas del evento (aparecen en el PDF)
          </label>
          <textarea
            id="ctz-notes"
            rows={2}
            value={doc.event.notes}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                event: { ...prev.event, notes: e.target.value },
              }))
            }
            placeholder="Restricciones alimentarias, requerimientos especiales del recinto, etc."
            className="w-full rounded-xl border border-brand-charcoal/20 px-3.5 py-2.5 text-sm focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
          />
        </div>
      </section>
    </div>
  );
}
