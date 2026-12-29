"use client";

import React, { useState } from "react";
import { clonePricing, STANDARD_COMMERCIAL_TERMS } from "@/lib/cotizador/catalog";
import { formatClp } from "@/lib/cotizador/schema";
import type {
  PdfDisplayMode,
  PricingConfig,
  QuoteBreakdown,
  QuoteDocumentV1,
} from "@/lib/cotizador/types";
import { IconChevronDown, IconPlus, IconRotateCcw, IconTrash } from "./Icons";

interface TarifasTabProps {
  doc: QuoteDocumentV1;
  breakdown: QuoteBreakdown;
  onChange: (updater: (prev: QuoteDocumentV1) => QuoteDocumentV1) => void;
}

const MODULE_RATE_FIELDS: Array<{
  key: Exclude<keyof PricingConfig, "basePricePerPax" | "scaleTiers" | "scaleOverride">;
  label: string;
  unit: string;
  step: number;
}> = [
  { key: "bocadoUnitPrice", label: "Bocado cóctel / malón", unit: "CLP / bocado", step: 50 },
  { key: "corderoUnitPrice", label: "Cordero al palo (15 kg)", unit: "CLP / cordero", step: 10000 },
  { key: "mediterraneaPerPax", label: "Estación mediterránea", unit: "CLP / PAX", step: 500 },
  { key: "postresPerPax", label: "Mesa dulce / postres", unit: "CLP / PAX", step: 500 },
  { key: "cafePerPax", label: "Estación café y té", unit: "CLP / PAX", step: 250 },
  { key: "mocktailsPerPax", label: "Barra mocktails", unit: "CLP / PAX", step: 500 },
  { key: "barraSoloServicioFixed", label: "Servicio barra + barman", unit: "CLP fijo", step: 10000 },
  { key: "aperitivoBarraPerPax", label: "Insumos aperitivo y barra", unit: "CLP / PAX", step: 500 },
  { key: "trasnochePerPax", label: "Trasnoche / bajón", unit: "CLP / PAX", step: 500 },
  { key: "vajillaCompletaPerPax", label: "Upgrade vajilla completa", unit: "CLP / PAX", step: 500 },
  { key: "mobiliarioComedorPerPax", label: "Mobiliario comedor", unit: "CLP / PAX", step: 500 },
];

const PAYMENT_PRESETS: Array<{ label: string; schedule: [number, number, number] }> = [
  { label: "30 / 30 / 40", schedule: [30, 30, 40] },
  { label: "50 / 50", schedule: [50, 50, 0] },
  { label: "50 / 30 / 20", schedule: [50, 30, 20] },
  { label: "100% Contado", schedule: [100, 0, 0] },
];

export default function TarifasTab({
  doc,
  breakdown,
  onChange,
}: TarifasTabProps) {
  const [clausesOpen, setClausesOpen] = useState(false);
  const [newClause, setNewClause] = useState("");

  const resetPricing = () => {
    onChange((prev) => ({
      ...prev,
      pricing: clonePricing(),
    }));
  };

  const schedSum =
    (Number(doc.commercial.paymentSchedule[0]) || 0) +
    (Number(doc.commercial.paymentSchedule[1]) || 0) +
    (Number(doc.commercial.paymentSchedule[2]) || 0);

  const toggleStandardTerm = (idx: number) => {
    onChange((prev) => {
      const disabled = new Set(prev.commercial.disabledStandardTerms ?? []);
      if (disabled.has(idx)) disabled.delete(idx);
      else disabled.add(idx);
      return {
        ...prev,
        commercial: {
          ...prev.commercial,
          disabledStandardTerms: Array.from(disabled).sort((a, b) => a - b),
        },
      };
    });
  };

  const addCustomClause = () => {
    const clean = newClause.trim();
    if (!clean) return;
    onChange((prev) => ({
      ...prev,
      commercial: {
        ...prev.commercial,
        customClauses: [...(prev.commercial.customClauses ?? []), clean],
      },
    }));
    setNewClause("");
  };

  const pdfOpts = doc.commercial.pdfOptions;

  return (
    <div className="space-y-5">
      {/* Opciones de presentación PDF */}
      <section className="space-y-4 rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div>
          <h2 className="ctz-heading font-bold text-brand-charcoal">
            Personalización del PDF
          </h2>
          <p className="mt-0.5 text-xs text-brand-charcoal/65">
            Elige si el cliente ve el desglose completo, agrupado por categoría o como paquete cerrado.
          </p>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="ctz-pdf-header"
            className="text-xs font-semibold text-brand-charcoal/75"
          >
            Etiqueta de encabezado PDF
          </label>
          <input
            id="ctz-pdf-header"
            type="text"
            value={pdfOpts.headerLabel}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                commercial: {
                  ...prev.commercial,
                  pdfOptions: {
                    ...prev.commercial.pdfOptions,
                    headerLabel: e.target.value,
                  },
                },
              }))
            }
            placeholder="Ej: PROPUESTA COMERCIAL / COTIZACIÓN"
            className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm font-semibold"
          />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-brand-charcoal/75">
            Visualización de precios en PDF
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                {
                  id: "detallado",
                  title: "Detallado",
                  sub: "Cada ítem por separado",
                },
                {
                  id: "resumen_categoria",
                  title: "Por categoría",
                  sub: "Subtotales agrupados",
                },
                {
                  id: "paquete_cerrado",
                  title: "Paquete cerrado",
                  sub: "Solo total global",
                },
              ] as Array<{ id: PdfDisplayMode; title: string; sub: string }>
            ).map((opt) => {
              const active = pdfOpts.pricingDisplay === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      commercial: {
                        ...prev.commercial,
                        pdfOptions: {
                          ...prev.commercial.pdfOptions,
                          pricingDisplay: opt.id,
                        },
                      },
                    }))
                  }
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-brand-charcoal bg-brand-charcoal text-brand-gold"
                      : "border-brand-charcoal/15 bg-brand-cream/25 text-brand-charcoal"
                  }`}
                >
                  <span className="block text-xs font-bold">{opt.title}</span>
                  <span className="mt-0.5 block text-[11px] opacity-75">
                    {opt.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          {pdfOpts.pricingDisplay === "detallado" && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-brand-charcoal/12 bg-brand-cream/30 px-3 py-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={pdfOpts.showUnitPrices}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    commercial: {
                      ...prev.commercial,
                      pdfOptions: {
                        ...prev.commercial.pdfOptions,
                        showUnitPrices: e.target.checked,
                      },
                    },
                  }))
                }
                className="size-4 accent-brand-gold"
              />
              <span>Mostrar columnas Cant. y Unitario</span>
            </label>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-brand-charcoal/12 bg-brand-cream/30 px-3 py-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={pdfOpts.showTerms}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  commercial: {
                    ...prev.commercial,
                    pdfOptions: {
                      ...prev.commercial.pdfOptions,
                      showTerms: e.target.checked,
                    },
                  },
                }))
              }
              className="size-4 accent-brand-gold"
            />
            <span>Incluir condiciones comerciales</span>
          </label>
        </div>
      </section>

      {/* Commercial & Discounts */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="ctz-heading mb-1 font-bold text-brand-charcoal">
          Descuentos, Ajustes e Impuestos
        </h2>
        <p className="mb-4 text-xs text-brand-charcoal/65">
          Controla los recargos comerciales, el 3% de Matrimonios.cl y la emisión con IVA.
        </p>

        <div className="space-y-4">
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-brand-charcoal/12 bg-brand-cream/35 p-3.5">
            <div>
              <span className="block text-sm font-bold text-brand-charcoal">
                Descuento Matrimonios.cl (3%)
              </span>
              <span className="cotizador-tabular text-xs text-brand-charcoal/65">
                Ahorro actual: -{formatClp(breakdown.matrimoniosClDiscountAmount)}
              </span>
            </div>
            <input
              type="checkbox"
              checked={doc.commercial.matrimoniosClDiscount || doc.event.channel === "matrimonios_cl"}
              onChange={(e) => {
                const checked = e.target.checked;
                onChange((prev) => ({
                  ...prev,
                  event: {
                    ...prev.event,
                    channel: checked ? "matrimonios_cl" : "directo",
                  },
                  commercial: {
                    ...prev.commercial,
                    matrimoniosClDiscount: checked,
                  },
                }));
              }}
              className="size-5 rounded accent-brand-gold"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[140px_1fr]">
            <div className="space-y-1">
              <label htmlFor="ctz-disc-type" className="text-xs font-semibold text-brand-charcoal/75">
                Tipo descuento
              </label>
              <select
                id="ctz-disc-type"
                value={doc.commercial.extraDiscountType}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    commercial: {
                      ...prev.commercial,
                      extraDiscountType:
                        e.target.value === "percent" ? "percent" : "fixed",
                    },
                  }))
                }
                className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 bg-white px-3 text-sm"
              >
                <option value="fixed">Monto CLP ($)</option>
                <option value="percent">Porcentaje (%)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="ctz-disc-val" className="text-xs font-semibold text-brand-charcoal/75">
                Descuento adicional
              </label>
              <input
                id="ctz-disc-val"
                type="number"
                inputMode="numeric"
                min={0}
                value={doc.commercial.extraDiscountValue}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    commercial: {
                      ...prev.commercial,
                      extraDiscountValue: Math.max(0, Number(e.target.value) || 0),
                    },
                  }))
                }
                className="cotizador-tabular min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="ctz-manual-adj" className="text-xs font-semibold text-brand-charcoal/75">
                Ajuste manual neto (+/- CLP)
              </label>
              <input
                id="ctz-manual-adj"
                type="number"
                inputMode="numeric"
                step={10000}
                value={doc.commercial.manualAdjustment}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    commercial: {
                      ...prev.commercial,
                      manualAdjustment: Math.round(Number(e.target.value) || 0),
                    },
                  }))
                }
                className="cotizador-tabular min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm font-bold"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="ctz-manual-reason" className="text-xs font-semibold text-brand-charcoal/75">
                Motivo del ajuste (ej. redondeo / cortesía)
              </label>
              <input
                id="ctz-manual-reason"
                type="text"
                value={doc.commercial.manualAdjustmentReason}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    commercial: {
                      ...prev.commercial,
                      manualAdjustmentReason: e.target.value,
                    },
                  }))
                }
                placeholder="Ej: Redondeo comercial"
                className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-brand-gold/40 bg-brand-charcoal px-4 py-3.5 text-brand-cream">
            <div>
              <span className="block text-sm font-bold">
                Incluir IVA 19% (Factura)
              </span>
              <span className="cotizador-tabular text-xs text-brand-cream/75">
                {doc.commercial.includeIva
                  ? `IVA sumado: ${formatClp(breakdown.iva)}`
                  : "Cotización en valores netos (sin IVA)"}
              </span>
            </div>
            <input
              type="checkbox"
              checked={doc.commercial.includeIva}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  commercial: {
                    ...prev.commercial,
                    includeIva: e.target.checked,
                  },
                }))
              }
              className="size-5 rounded accent-brand-gold"
            />
          </label>
        </div>
      </section>

      {/* Plan de Pagos & Cláusulas Editables */}
      <section className="space-y-4 rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div>
          <h2 className="ctz-heading font-bold text-brand-charcoal">
            Plan de Pagos y Cláusulas
          </h2>
          <p className="mt-0.5 text-xs text-brand-charcoal/65">
            Personaliza cuotas (deja 0% para omitir una cuota) y activa o redacta cláusulas.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PAYMENT_PRESETS.map((p) => {
            const active =
              doc.commercial.paymentSchedule[0] === p.schedule[0] &&
              doc.commercial.paymentSchedule[1] === p.schedule[1] &&
              doc.commercial.paymentSchedule[2] === p.schedule[2];
            return (
              <button
                key={p.label}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    commercial: {
                      ...prev.commercial,
                      paymentSchedule: [...p.schedule] as [number, number, number],
                    },
                  }))
                }
                className={`min-h-9 rounded-full border px-3 text-xs font-bold transition ${
                  active
                    ? "border-brand-charcoal bg-brand-charcoal text-brand-gold"
                    : "border-brand-charcoal/15 bg-brand-cream/30 text-brand-charcoal"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {["Cuota 1 (%)", "Cuota 2 (%)", "Cuota 3 (%)"].map((label, idx) => (
            <div key={label} className="space-y-1">
              <label className="block text-[11px] font-semibold text-brand-charcoal/70">
                {label}
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={doc.commercial.paymentSchedule[idx]}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)));
                  onChange((prev) => {
                    const next: [number, number, number] = [
                      prev.commercial.paymentSchedule[0],
                      prev.commercial.paymentSchedule[1],
                      prev.commercial.paymentSchedule[2],
                    ];
                    next[idx] = val;
                    return {
                      ...prev,
                      commercial: { ...prev.commercial, paymentSchedule: next },
                    };
                  });
                }}
                className="cotizador-tabular min-h-10 w-full rounded-xl border border-brand-charcoal/20 px-2 text-center text-sm font-bold"
              />
            </div>
          ))}
        </div>
        {schedSum !== 100 && (
          <p className="text-xs font-semibold text-amber-800">
            Suma actual: {schedSum}%. Se prorrateará proporcionalmente al 100% del total.
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[140px_1fr]">
          <div className="space-y-1">
            <label htmlFor="ctz-validity" className="text-xs font-semibold text-brand-charcoal/75">
              Validez (días)
            </label>
            <input
              id="ctz-validity"
              type="number"
              inputMode="numeric"
              min={1}
              value={doc.commercial.validityDays}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  commercial: {
                    ...prev.commercial,
                    validityDays: Math.max(1, Math.round(Number(e.target.value) || 30)),
                  },
                }))
              }
              className="cotizador-tabular min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm font-bold"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ctz-terms-extra" className="text-xs font-semibold text-brand-charcoal/75">
              Nota legal adicional (opcional)
            </label>
            <input
              id="ctz-terms-extra"
              type="text"
              value={doc.commercial.customTermsNotes}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  commercial: {
                    ...prev.commercial,
                    customTermsNotes: e.target.value,
                  },
                }))
              }
              placeholder="Ej: Incluye ingreso anticipado de insumos"
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm"
            />
          </div>
        </div>

        {/* Collapsible clauses selector */}
        <div className="rounded-xl border border-brand-charcoal/12 bg-brand-cream/25">
          <button
            type="button"
            onClick={() => setClausesOpen((prev) => !prev)}
            className="flex w-full items-center justify-between px-3.5 py-3 text-left text-xs font-bold text-brand-charcoal"
          >
            <span>
              Cláusulas estándar (
              {STANDARD_COMMERCIAL_TERMS.length -
                (doc.commercial.disabledStandardTerms?.length ?? 0)}
              /{STANDARD_COMMERCIAL_TERMS.length} activas) +{" "}
              {doc.commercial.customClauses?.length ?? 0} propias
            </span>
            <IconChevronDown
              className={`size-4 text-brand-charcoal/60 transition-transform ${
                clausesOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {clausesOpen && (
            <div className="space-y-3 border-t border-brand-charcoal/10 p-3.5">
              <div className="space-y-2">
                {STANDARD_COMMERCIAL_TERMS.map((term, idx) => {
                  const active = !(doc.commercial.disabledStandardTerms ?? []).includes(idx);
                  return (
                    <label
                      key={idx}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg p-2 text-xs ${
                        active ? "bg-white text-brand-charcoal" : "text-brand-charcoal/45 line-through"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleStandardTerm(idx)}
                        className="mt-0.5 size-4 shrink-0 accent-brand-gold"
                      />
                      <span className="leading-snug">{term}</span>
                    </label>
                  );
                })}
              </div>

              {(doc.commercial.customClauses ?? []).length > 0 && (
                <div className="space-y-1.5 border-t border-brand-charcoal/10 pt-3">
                  <p className="text-[11px] font-bold text-brand-charcoal/70">
                    Cláusulas propias:
                  </p>
                  {doc.commercial.customClauses.map((clause, idx) => (
                    <div key={`cc-${idx}`} className="flex items-start gap-2 rounded-lg bg-white p-2 text-xs">
                      <span className="flex-1">{clause}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            commercial: {
                              ...prev.commercial,
                              customClauses: prev.commercial.customClauses.filter(
                                (_, i) => i !== idx
                              ),
                            },
                          }))
                        }
                        aria-label="Eliminar cláusula"
                        className="text-red-700"
                      >
                        <IconTrash className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newClause}
                  onChange={(e) => setNewClause(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomClause();
                    }
                  }}
                  placeholder="Agregar cláusula propia..."
                  className="min-h-10 min-w-0 flex-1 rounded-xl border border-brand-charcoal/20 bg-white px-3 text-xs"
                />
                <button
                  type="button"
                  onClick={addCustomClause}
                  className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-brand-charcoal px-3 text-xs font-bold text-brand-gold"
                >
                  <IconPlus className="size-3.5" />
                  <span>Sumar</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Formula Calibration */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Parámetros de la Fórmula (Editables)
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              Ajusta las tarifas base y guarda el JSON para reutilizar tu configuración.
            </p>
          </div>
          <button
            type="button"
            onClick={resetPricing}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-brand-charcoal/20 px-3 text-xs font-bold text-brand-charcoal hover:bg-brand-cream"
          >
            <IconRotateCcw className="size-3.5" />
            <span>Restaurar calibrados</span>
          </button>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1 rounded-xl bg-brand-cream/40 p-3">
            <label htmlFor="ctz-base-piqueo" className="text-xs font-bold text-brand-charcoal">
              Base Piqueo Parrilla / PAX
            </label>
            <input
              id="ctz-base-piqueo"
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              value={doc.pricing.basePricePerPax.piqueo_parrilla}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  pricing: {
                    ...prev.pricing,
                    basePricePerPax: {
                      ...prev.pricing.basePricePerPax,
                      piqueo_parrilla: Math.max(0, Math.round(Number(e.target.value) || 0)),
                    },
                  },
                }))
              }
              className="cotizador-tabular min-h-10 w-full rounded-lg border border-brand-charcoal/20 bg-white px-3 text-sm font-bold"
            />
          </div>

          <div className="space-y-1 rounded-xl bg-brand-cream/40 p-3">
            <label htmlFor="ctz-base-buffet" className="text-xs font-bold text-brand-charcoal">
              Base Buffet del Asador / PAX
            </label>
            <input
              id="ctz-base-buffet"
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              value={doc.pricing.basePricePerPax.buffet_asador}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  pricing: {
                    ...prev.pricing,
                    basePricePerPax: {
                      ...prev.pricing.basePricePerPax,
                      buffet_asador: Math.max(0, Math.round(Number(e.target.value) || 0)),
                    },
                  },
                }))
              }
              className="cotizador-tabular min-h-10 w-full rounded-lg border border-brand-charcoal/20 bg-white px-3 text-sm font-bold"
            />
          </div>
        </div>

        <div className="mb-4 rounded-xl border border-brand-charcoal/10 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-brand-charcoal">
              Tramos de factor de escala por volumen
            </span>
            <label className="flex items-center gap-2 text-xs">
              <span className="text-brand-charcoal/70">Override:</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.05"
                min="0.1"
                max="3"
                placeholder="Auto"
                value={doc.pricing.scaleOverride ?? ""}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    pricing: {
                      ...prev.pricing,
                      scaleOverride:
                        e.target.value === ""
                          ? null
                          : Math.max(0.1, Number(e.target.value) || 1),
                    },
                  }))
                }
                className="cotizador-tabular min-h-8 w-20 rounded-lg border border-brand-charcoal/20 px-2 text-center text-xs font-bold"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {doc.pricing.scaleTiers.map((tier, idx) => (
              <div
                key={`${tier.minPax}-${tier.maxPax}`}
                className="rounded-lg bg-brand-cream/35 p-2"
              >
                <span className="block text-[10px] font-bold text-brand-charcoal/70">
                  {tier.maxPax > 1000
                    ? `> ${tier.minPax - 1} PAX`
                    : `${tier.minPax}–${tier.maxPax} PAX`}
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.05"
                  min="0.1"
                  max="3"
                  value={tier.factor}
                  onChange={(e) => {
                    const nextFactor = Math.max(0.1, Number(e.target.value) || 1);
                    onChange((prev) => ({
                      ...prev,
                      pricing: {
                        ...prev.pricing,
                        scaleTiers: prev.pricing.scaleTiers.map((t, i) =>
                          i === idx ? { ...t, factor: nextFactor } : t
                        ),
                      },
                    }));
                  }}
                  aria-label={`Factor escala ${tier.label}`}
                  className="cotizador-tabular mt-1 min-h-8 w-full rounded border border-brand-charcoal/20 bg-white px-2 text-center text-xs font-bold"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {MODULE_RATE_FIELDS.map((field) => (
            <div key={field.key} className="flex items-center justify-between gap-2 rounded-xl border border-brand-charcoal/10 px-3 py-2">
              <div className="min-w-0">
                <span className="block text-xs font-bold text-brand-charcoal">
                  {field.label}
                </span>
                <span className="text-[10px] text-brand-charcoal/60">
                  {field.unit}
                </span>
              </div>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={field.step}
                value={doc.pricing[field.key]}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    pricing: {
                      ...prev.pricing,
                      [field.key]: Math.max(0, Math.round(Number(e.target.value) || 0)),
                    },
                  }))
                }
                aria-label={field.label}
                className="cotizador-tabular min-h-9 w-28 shrink-0 rounded-lg border border-brand-charcoal/20 px-2.5 text-right text-xs font-bold"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
