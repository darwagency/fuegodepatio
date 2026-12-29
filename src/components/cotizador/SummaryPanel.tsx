"use client";

import React from "react";
import { formatClp, formatDateEs } from "@/lib/cotizador/schema";
import type { QuoteBreakdown, QuoteDocumentV1 } from "@/lib/cotizador/types";
import {
  IconAlert,
  IconCode,
  IconCopy,
  IconEye,
  IconFileText,
  IconListPlus,
  IconShare,
  IconSparkles,
  IconUpload,
} from "./Icons";

interface SummaryPanelProps {
  doc: QuoteDocumentV1;
  breakdown: QuoteBreakdown;
  mode: "sidebar" | "full";
  isExportingPdf: boolean;
  onExportPdf: () => void;
  onOpenPdfPreview?: () => void;
  onOpenJsonExport: () => void;
  onOpenJsonImport: () => void;
  onCopyWhatsApp: () => void;
  onToggleBarQuick: () => void;
  onJumpToCustom: () => void;
  onOpenPresets: () => void;
}

export default function SummaryPanel({
  doc,
  breakdown,
  mode,
  isExportingPdf,
  onExportPdf,
  onOpenPdfPreview,
  onOpenJsonExport,
  onOpenJsonImport,
  onCopyWhatsApp,
  onToggleBarQuick,
  onJumpToCustom,
  onOpenPresets,
}: SummaryPanelProps) {
  const isFull = mode === "full";
  const barDiff =
    doc.menu.drinks.mode === "barra_completa"
      ? -Math.round(doc.pricing.aperitivoBarraPerPax * doc.event.pax)
      : Math.round(doc.pricing.aperitivoBarraPerPax * doc.event.pax);

  const visibleCustomFields = doc.event.customFields.filter(
    (f) => f.label.trim() || f.value.trim()
  );
  const visibleCustomSections = doc.customSections.filter(
    (s) => s.title.trim() || s.content.trim()
  );

  const pdfDisplayBadge =
    doc.commercial.pdfOptions.pricingDisplay === "paquete_cerrado"
      ? "PDF: Paquete cerrado"
      : doc.commercial.pdfOptions.pricingDisplay === "resumen_categoria"
      ? "PDF: Por categoría"
      : "PDF: Detallado";

  return (
    <div className={isFull ? "space-y-5" : "space-y-4"}>
      {/* Highlight Total Card */}
      <div className="overflow-hidden rounded-2xl border border-brand-gold/35 bg-brand-charcoal text-brand-cream shadow-lg">
        <div className="px-5 py-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-gold">
                {doc.commercial.includeIva ? "Total con IVA (19%)" : "Total Neto (Sin IVA)"}
              </p>
              <p className="cotizador-tabular mt-1 text-3xl font-extrabold tracking-tight text-white">
                {formatClp(breakdown.total)}
              </p>
            </div>
            <span className="cotizador-tabular rounded-full bg-brand-gold/15 px-2.5 py-1 text-xs font-bold text-brand-gold">
              {doc.event.pax} PAX
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-cream/80">
            <span className="cotizador-tabular">
              <strong className="text-brand-gold">
                {formatClp(
                  doc.commercial.includeIva
                    ? breakdown.totalPerPax
                    : breakdown.pricePerPax
                )}
              </strong>{" "}
              / PAX
            </span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-brand-cream/90">
              {pdfDisplayBadge}
            </span>
          </div>

          {/* Logistics KPIs */}
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-brand-cream/10 pt-3">
            <div className="rounded-xl bg-white/5 px-2.5 py-2 text-center">
              <span className="block text-[10px] uppercase tracking-wider text-brand-cream/60">
                Carne
              </span>
              <span className="cotizador-tabular text-xs font-bold text-white">
                {breakdown.meatTotalKg} kg
                {breakdown.corderoTotalKg > 0 ? ` +${breakdown.corderoTotalKg}` : ""}
              </span>
            </div>
            <div className="rounded-xl bg-white/5 px-2.5 py-2 text-center">
              <span className="block text-[10px] uppercase tracking-wider text-brand-cream/60">
                Bocados
              </span>
              <span className="cotizador-tabular text-xs font-bold text-white">
                {breakdown.totalBocados}
              </span>
            </div>
            <div className="rounded-xl bg-white/5 px-2.5 py-2 text-center">
              <span className="block text-[10px] uppercase tracking-wider text-brand-cream/60">
                Equipo
              </span>
              <span className="cotizador-tabular text-xs font-bold text-white">
                {breakdown.totalStaff} pers.
              </span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2 border-t border-brand-cream/10 bg-black/15 p-3">
          <button
            type="button"
            onClick={onExportPdf}
            disabled={isExportingPdf}
            className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-gold px-4 text-sm font-bold text-brand-charcoal transition hover:brightness-95 active:scale-[0.99] disabled:opacity-60"
          >
            <IconFileText className="size-4" />
            <span>{isExportingPdf ? "Generando PDF..." : "Exportar PDF"}</span>
          </button>

          {onOpenPdfPreview && (
            <button
              type="button"
              onClick={onOpenPdfPreview}
              className="col-span-2 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-brand-gold/45 bg-brand-gold/12 px-3 text-xs font-bold text-brand-gold transition hover:bg-brand-gold/22"
            >
              <IconEye className="size-4" />
              <span>Vista previa PDF en vivo</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenJsonExport}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-brand-cream/20 bg-white/5 px-3 text-xs font-bold text-brand-cream transition hover:bg-white/10"
          >
            <IconCode className="size-4 text-brand-gold" />
            <span>Exportar JSON</span>
          </button>

          <button
            type="button"
            onClick={onOpenJsonImport}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-brand-cream/20 bg-white/5 px-3 text-xs font-bold text-brand-cream transition hover:bg-white/10"
          >
            <IconUpload className="size-4 text-brand-gold" />
            <span>Cargar JSON</span>
          </button>

          <button
            type="button"
            onClick={onCopyWhatsApp}
            className="col-span-2 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-brand-cream transition hover:bg-white/15"
          >
            <IconShare className="size-4 text-brand-gold" />
            <span>Copiar resumen para WhatsApp</span>
          </button>
        </div>
      </div>

      {/* Quick Bar Toggle Comparison */}
      {doc.menu.drinks.mode !== "cliente" && (
        <button
          type="button"
          onClick={onToggleBarQuick}
          className="flex w-full items-center justify-between rounded-xl border border-brand-gold/40 bg-white px-4 py-2.5 text-left text-xs shadow-sm transition hover:bg-brand-cream/50"
        >
          <span className="font-semibold text-brand-charcoal">
            {doc.menu.drinks.mode === "barra_completa"
              ? "Probar variante SIN barra (bebidas cliente)"
              : "Probar variante CON barra completa"}
          </span>
          <span className="cotizador-tabular font-extrabold text-brand-charcoal">
            {barDiff > 0 ? `+${formatClp(barDiff)}` : formatClp(barDiff)}
          </span>
        </button>
      )}

      {/* Warnings */}
      {breakdown.warnings.length > 0 && (
        <div className="space-y-1.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
          {breakdown.warnings.map((w, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <IconAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Itemized breakdown / Empty state */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="ctz-heading font-bold text-brand-charcoal">
            Desglose en Tiempo Real
          </h2>
          <span className="text-[11px] font-semibold text-brand-charcoal/55">
            {breakdown.lines.length} ítems
          </span>
        </div>

        {breakdown.lines.length === 0 ? (
          <div className="space-y-3 rounded-xl border-2 border-dashed border-brand-charcoal/15 bg-brand-cream/25 p-5 text-center">
            <p className="text-xs font-semibold text-brand-charcoal/75">
              Sin partidas aún (modo libre en $0).
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onJumpToCustom}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-gold px-3 text-xs font-bold text-brand-charcoal"
              >
                <IconListPlus className="size-4" />
                <span>Agregar partida en A medida</span>
              </button>
              <button
                type="button"
                onClick={onOpenPresets}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-brand-charcoal/20 bg-white px-3 text-xs font-bold text-brand-charcoal"
              >
                <IconSparkles className="size-4" />
                <span>Cargar plantilla de referencia</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="divide-y divide-brand-charcoal/8">
              {breakdown.lines.map((line) => (
                <div key={line.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-brand-charcoal sm:text-[13px]">
                      {line.label}
                    </p>
                    {isFull && (
                      <p className="mt-0.5 text-[11px] leading-snug text-brand-charcoal/65">
                        {line.detail}
                      </p>
                    )}
                    <p className="cotizador-tabular mt-0.5 text-[11px] text-brand-charcoal/55">
                      {line.unitLabel === "%"
                        ? `${line.qty}% sobre subtotal`
                        : `${line.qty} ${line.unitLabel} × ${formatClp(line.unitPrice)}`}
                    </p>
                  </div>
                  <span className="cotizador-tabular shrink-0 text-xs font-extrabold text-brand-charcoal sm:text-sm">
                    {formatClp(line.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-1.5 border-t border-brand-charcoal/15 pt-3 text-xs">
              <div className="flex justify-between text-brand-charcoal/75">
                <span>Subtotal neto</span>
                <span className="cotizador-tabular font-semibold">
                  {formatClp(breakdown.subtotalBeforeDiscounts)}
                </span>
              </div>
              {breakdown.matrimoniosClDiscountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Descuento Matrimonios.cl (3%)</span>
                  <span className="cotizador-tabular font-semibold">
                    -{formatClp(breakdown.matrimoniosClDiscountAmount)}
                  </span>
                </div>
              )}
              {breakdown.extraDiscountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Descuento adicional</span>
                  <span className="cotizador-tabular font-semibold">
                    -{formatClp(breakdown.extraDiscountAmount)}
                  </span>
                </div>
              )}
              {breakdown.manualAdjustment !== 0 && (
                <div className="flex justify-between text-brand-charcoal/80">
                  <span>
                    Ajuste manual
                    {doc.commercial.manualAdjustmentReason
                      ? ` (${doc.commercial.manualAdjustmentReason})`
                      : ""}
                  </span>
                  <span className="cotizador-tabular font-semibold">
                    {formatClp(breakdown.manualAdjustment)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-brand-charcoal/10 pt-2 text-sm font-extrabold text-brand-charcoal">
                <span>Total Neto</span>
                <span className="cotizador-tabular">{formatClp(breakdown.neto)}</span>
              </div>
              {doc.commercial.includeIva && (
                <>
                  <div className="flex justify-between text-brand-charcoal/75">
                    <span>IVA (19%)</span>
                    <span className="cotizador-tabular font-semibold">
                      {formatClp(breakdown.iva)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-brand-charcoal">
                    <span>Total con IVA</span>
                    <span className="cotizador-tabular">{formatClp(breakdown.total)}</span>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </section>

      {/* Full mode extras */}
      {isFull && (
        <>
          {(visibleCustomFields.length > 0 || visibleCustomSections.length > 0) && (
            <section className="space-y-3 rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
              <h2 className="ctz-heading font-bold text-brand-charcoal">
                Campos y Bloques Personalizados
              </h2>
              {visibleCustomFields.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {visibleCustomFields.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-xl border border-brand-charcoal/10 bg-brand-cream/35 px-3 py-2 text-xs"
                    >
                      <span className="block font-bold text-brand-charcoal/70">
                        {f.label || "Campo"}{" "}
                        {!f.showInPdf && (
                          <span className="rounded bg-white px-1 py-0.5 text-[9px] text-brand-charcoal/50">
                            Solo interno
                          </span>
                        )}
                      </span>
                      <span className="text-brand-charcoal">{f.value || "-"}</span>
                    </div>
                  ))}
                </div>
              )}
              {visibleCustomSections.length > 0 && (
                <div className="space-y-2">
                  {visibleCustomSections.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-brand-charcoal/10 bg-brand-cream/25 p-3 text-xs"
                    >
                      <span className="block font-bold text-brand-charcoal">
                        {s.title || "Sección"}{" "}
                        {!s.showInPdf && (
                          <span className="rounded bg-white px-1 py-0.5 text-[9px] text-brand-charcoal/50">
                            Solo interno
                          </span>
                        )}
                      </span>
                      <p className="mt-1 whitespace-pre-line text-brand-charcoal/80">
                        {s.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="ctz-heading mb-3 font-bold text-brand-charcoal">
              Plan de Pagos ({breakdown.installments.map((i) => `${i.percentage}%`).join(" / ")})
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {breakdown.installments.map((inst) => (
                <div
                  key={inst.index}
                  className="rounded-xl border border-brand-charcoal/10 bg-brand-cream/40 p-3"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-charcoal/60">
                    Cuota {inst.index} ({inst.percentage}%)
                  </span>
                  <p className="cotizador-tabular mt-1 text-base font-extrabold text-brand-charcoal">
                    {formatClp(inst.amount)}
                  </p>
                  <p className="mt-1 text-[11px] text-brand-charcoal/70">
                    {inst.dueLabel}
                    {inst.dueDate ? ` · ${formatDateEs(inst.dueDate)}` : ""}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {(breakdown.includedList.length > 0 || breakdown.notIncludedList.length > 0) && (
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm">
                <h3 className="ctz-subheading mb-2 font-bold text-emerald-800">
                  El servicio incluye
                </h3>
                <ul className="space-y-1.5 text-xs leading-relaxed text-brand-charcoal/80">
                  {breakdown.includedList.map((item, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-bold text-emerald-600">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm">
                <h3 className="ctz-subheading mb-2 font-bold text-brand-charcoal/80">
                  No incluye
                </h3>
                <ul className="space-y-1.5 text-xs leading-relaxed text-brand-charcoal/75">
                  {breakdown.notIncludedList.map((item, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-bold text-brand-charcoal/40">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-brand-charcoal/10 bg-white p-3">
            <button
              type="button"
              onClick={onCopyWhatsApp}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-cream px-3 text-xs font-bold text-brand-charcoal"
            >
              <IconCopy className="size-4" />
              <span>Copiar WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={onOpenJsonExport}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-cream px-3 text-xs font-bold text-brand-charcoal"
            >
              <IconCode className="size-4" />
              <span>Ver plantilla JSON</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
