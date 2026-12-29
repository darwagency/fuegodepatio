"use client";

import React, { useState } from "react";
import {
  LINE_CATEGORY_LABELS,
  QUICK_CUSTOM_SECTION_PRESETS,
} from "@/lib/cotizador/catalog";
import { formatClp } from "@/lib/cotizador/schema";
import type {
  CustomItemBillingMode,
  QuoteBreakdown,
  QuoteCustomItem,
  QuoteDocumentV1,
  QuoteLineCategory,
} from "@/lib/cotizador/types";
import {
  IconArrowDown,
  IconArrowUp,
  IconCopy,
  IconPlus,
  IconTrash,
} from "./Icons";

interface CustomBuilderTabProps {
  doc: QuoteDocumentV1;
  breakdown: QuoteBreakdown;
  onChange: (updater: (prev: QuoteDocumentV1) => QuoteDocumentV1) => void;
}

const CATEGORY_OPTIONS: QuoteLineCategory[] = [
  "gastronomia",
  "bebestibles",
  "montaje",
  "adicionales",
  "venue",
  "logistica",
  "otros",
];

function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const nextIndex = index + delta;
  if (nextIndex < 0 || nextIndex >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  copy.splice(nextIndex, 0, item);
  return copy;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function CustomBuilderTab({
  doc,
  breakdown,
  onChange,
}: CustomBuilderTabProps) {
  const [newInclude, setNewInclude] = useState("");
  const [newNotInclude, setNewNotInclude] = useState("");

  const addCustomItem = (partial: Partial<QuoteCustomItem>) => {
    const item: QuoteCustomItem = {
      id: makeId("ci"),
      name: partial.name ?? "",
      detail: partial.detail ?? "",
      category: partial.category ?? "gastronomia",
      billingMode: partial.billingMode ?? "fixed",
      qty: partial.qty ?? 1,
      unitLabel: partial.unitLabel ?? "u.",
      unitPrice: partial.unitPrice ?? 0,
      enabled: true,
    };
    onChange((prev) => ({
      ...prev,
      customItems: [...prev.customItems, item],
    }));
  };

  const updateCustomItem = (id: string, patch: Partial<QuoteCustomItem>) => {
    onChange((prev) => ({
      ...prev,
      customItems: prev.customItems.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    }));
  };

  const addCustomSection = (title = "", content = "") => {
    onChange((prev) => ({
      ...prev,
      customSections: [
        ...prev.customSections,
        { id: makeId("sec"), title, content, showInPdf: true },
      ],
    }));
  };

  const getComputedSubtotal = (id: string): number =>
    breakdown.lines.find((l) => l.id === `custom_${id}`)?.subtotal ?? 0;

  const copyAutoScopeToManual = () => {
    onChange((prev) => ({
      ...prev,
      scope: {
        mode: "custom_only",
        customIncluded: [...breakdown.includedList],
        customNotIncluded: [...breakdown.notIncludedList],
      },
    }));
  };

  const addScopeBullet = (field: "customIncluded" | "customNotIncluded", value: string) => {
    const clean = value.trim();
    if (!clean) return;
    onChange((prev) => ({
      ...prev,
      scope: {
        ...prev.scope,
        [field]: [...prev.scope[field], clean],
      },
    }));
    if (field === "customIncluded") setNewInclude("");
    else setNewNotInclude("");
  };

  return (
    <div className="space-y-5">
      {/* 1. Partidas Económicas Libres */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Partidas Económicas a Medida
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              Arma cualquier cobro libre sin depender de plantillas: monto fijo, por PAX o porcentaje sobre el subtotal.
            </p>
          </div>
          <span className="cotizador-tabular rounded-full bg-brand-charcoal px-3 py-1 text-xs font-bold text-brand-gold">
            {doc.customItems.filter((c) => c.enabled !== false).length} activas
          </span>
        </div>

        {/* Quick-add buttons */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              addCustomItem({
                name: "Servicio por persona",
                category: "gastronomia",
                billingMode: "per_pax",
                qty: 1,
                unitPrice: 35000,
              })
            }
            className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-brand-gold bg-brand-gold/20 px-3 text-xs font-bold text-brand-charcoal transition hover:bg-brand-gold/30"
          >
            <IconPlus className="size-3.5" />
            <span>Servicio / PAX</span>
          </button>
          <button
            type="button"
            onClick={() =>
              addCustomItem({
                name: "Partida fija",
                category: "adicionales",
                billingMode: "fixed",
                qty: 1,
                unitLabel: "servicio",
                unitPrice: 150000,
              })
            }
            className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-brand-charcoal/15 bg-brand-cream/40 px-3 text-xs font-bold text-brand-charcoal transition hover:bg-brand-cream"
          >
            <IconPlus className="size-3.5" />
            <span>Ítem fijo</span>
          </button>
          <button
            type="button"
            onClick={() =>
              addCustomItem({
                name: "Producción / Coordinación Integral",
                category: "otros",
                billingMode: "percent",
                qty: 1,
                unitPrice: 10,
              })
            }
            className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-brand-charcoal/15 bg-brand-cream/40 px-3 text-xs font-bold text-brand-charcoal transition hover:bg-brand-cream"
          >
            <IconPlus className="size-3.5" />
            <span>% Subtotal</span>
          </button>
          <button
            type="button"
            onClick={() =>
              addCustomItem({
                name: "Menú Infantil",
                detail: "Porción adaptada para niños (indicar cantidad).",
                category: "gastronomia",
                billingMode: "fixed",
                qty: 10,
                unitLabel: "niños",
                unitPrice: 18000,
              })
            }
            className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-brand-charcoal/15 bg-brand-cream/40 px-3 text-xs font-bold text-brand-charcoal transition hover:bg-brand-cream"
          >
            <IconPlus className="size-3.5" />
            <span>Menú Infantil</span>
          </button>
        </div>

        {doc.customItems.length === 0 ? (
          <div className="mt-4 rounded-xl border-2 border-dashed border-brand-charcoal/15 bg-brand-cream/25 px-4 py-6 text-center text-xs text-brand-charcoal/65">
            Aún no hay partidas a medida. Usa los botones de arriba para crear tu cotización desde cero.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {doc.customItems.map((item, idx) => {
              const subtotal = getComputedSubtotal(item.id);
              const isEnabled = item.enabled !== false;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 transition ${
                    isEnabled
                      ? "border-brand-charcoal/15 bg-brand-cream/20"
                      : "border-brand-charcoal/10 bg-gray-50 opacity-65"
                  }`}
                >
                  {/* Top row controls */}
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-brand-charcoal">
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={(e) =>
                          updateCustomItem(item.id, { enabled: e.target.checked })
                        }
                        className="size-4 rounded accent-brand-gold"
                      />
                      <span>Activa</span>
                    </label>

                    <div className="flex items-center gap-1">
                      <span className="cotizador-tabular mr-2 rounded-full bg-brand-charcoal px-2.5 py-0.5 text-xs font-extrabold text-brand-gold">
                        {isEnabled ? formatClp(subtotal) : "$0"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            customItems: moveItem(prev.customItems, idx, -1),
                          }))
                        }
                        disabled={idx === 0}
                        aria-label="Subir partida"
                        className="flex size-8 items-center justify-center rounded-lg border border-brand-charcoal/15 bg-white disabled:opacity-30"
                      >
                        <IconArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            customItems: moveItem(prev.customItems, idx, 1),
                          }))
                        }
                        disabled={idx === doc.customItems.length - 1}
                        aria-label="Bajar partida"
                        className="flex size-8 items-center justify-center rounded-lg border border-brand-charcoal/15 bg-white disabled:opacity-30"
                      >
                        <IconArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            customItems: [
                              ...prev.customItems.slice(0, idx + 1),
                              { ...item, id: makeId("ci"), name: `${item.name} (copia)` },
                              ...prev.customItems.slice(idx + 1),
                            ],
                          }))
                        }
                        aria-label="Duplicar partida"
                        className="flex size-8 items-center justify-center rounded-lg border border-brand-charcoal/15 bg-white"
                      >
                        <IconCopy className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            customItems: prev.customItems.filter((c) => c.id !== item.id),
                          }))
                        }
                        aria-label="Eliminar partida"
                        className="flex size-8 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                      >
                        <IconTrash className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Name & Detail */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) =>
                        updateCustomItem(item.id, { name: e.target.value })
                      }
                      placeholder="Nombre de la partida (ej: Asado de Tira Especial)"
                      className="min-h-10 w-full rounded-xl border border-brand-charcoal/20 bg-white px-3 text-sm font-semibold"
                    />
                    <input
                      type="text"
                      value={item.detail ?? ""}
                      onChange={(e) =>
                        updateCustomItem(item.id, { detail: e.target.value })
                      }
                      placeholder="Detalle o descripción para el PDF"
                      className="min-h-10 w-full rounded-xl border border-brand-charcoal/20 bg-white px-3 text-xs"
                    />
                  </div>

                  {/* Category / Mode / Qty / Price */}
                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <select
                      aria-label="Categoría de la partida"
                      value={item.category}
                      onChange={(e) =>
                        updateCustomItem(item.id, {
                          category: e.target.value as QuoteLineCategory,
                        })
                      }
                      className="min-h-10 rounded-xl border border-brand-charcoal/20 bg-white px-2.5 text-xs font-medium"
                    >
                      {CATEGORY_OPTIONS.map((cat) => (
                        <option key={cat} value={cat}>
                          {LINE_CATEGORY_LABELS[cat]}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Modo de cobro"
                      value={item.billingMode}
                      onChange={(e) =>
                        updateCustomItem(item.id, {
                          billingMode: e.target.value as CustomItemBillingMode,
                          unitPrice:
                            e.target.value === "percent" && item.unitPrice > 100
                              ? 10
                              : item.unitPrice,
                        })
                      }
                      className="min-h-10 rounded-xl border border-brand-charcoal/20 bg-white px-2.5 text-xs font-medium"
                    >
                      <option value="fixed">Monto fijo ($)</option>
                      <option value="per_pax">Por PAX (×{doc.event.pax})</option>
                      <option value="percent">% del subtotal</option>
                    </select>

                    {item.billingMode === "fixed" ? (
                      <div className="flex gap-1">
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          value={item.qty}
                          onChange={(e) =>
                            updateCustomItem(item.id, {
                              qty: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          aria-label="Cantidad"
                          className="cotizador-tabular min-h-10 w-16 rounded-xl border border-brand-charcoal/20 bg-white px-2 text-center text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={item.unitLabel ?? "u."}
                          onChange={(e) =>
                            updateCustomItem(item.id, { unitLabel: e.target.value })
                          }
                          placeholder="Unidad"
                          aria-label="Etiqueta de unidad"
                          className="min-h-10 min-w-0 flex-1 rounded-xl border border-brand-charcoal/20 bg-white px-2 text-xs"
                        />
                      </div>
                    ) : (
                      <div className="flex min-h-10 items-center justify-center rounded-xl border border-brand-charcoal/10 bg-white/70 px-2 text-[11px] font-semibold text-brand-charcoal/65">
                        {item.billingMode === "per_pax"
                          ? `Auto: ${doc.event.pax} PAX`
                          : "Sobre subtotal"}
                      </div>
                    )}

                    <div className="relative">
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step={item.billingMode === "percent" ? 0.5 : 1000}
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateCustomItem(item.id, {
                            unitPrice: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        aria-label={
                          item.billingMode === "percent" ? "Porcentaje" : "Valor unitario CLP"
                        }
                        className="cotizador-tabular min-h-10 w-full rounded-xl border border-brand-gold bg-white px-3 pr-7 text-right text-xs font-extrabold"
                      />
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-brand-charcoal/50">
                        {item.billingMode === "percent" ? "%" : "$"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Bloques / Secciones Libres para el PDF */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Bloques Libres de Propuesta (PDF)
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              Agrega secciones como menú infantil, cronograma, protocolos veganos o especificaciones técnicas.
            </p>
          </div>
          <span className="rounded-full bg-brand-cream px-2.5 py-1 text-[11px] font-bold text-brand-charcoal">
            {doc.customSections.length} bloques
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_CUSTOM_SECTION_PRESETS.map((preset) => (
            <button
              key={preset.title}
              type="button"
              onClick={() => addCustomSection(preset.title, preset.content)}
              className="min-h-9 rounded-full border border-brand-charcoal/15 bg-brand-cream/40 px-3 text-xs font-semibold text-brand-charcoal transition hover:border-brand-gold hover:bg-brand-cream"
            >
              + {preset.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => addCustomSection("", "")}
            className="min-h-9 rounded-full border border-brand-gold bg-brand-gold/25 px-3 text-xs font-bold text-brand-charcoal"
          >
            + Bloque libre
          </button>
        </div>

        {doc.customSections.length > 0 && (
          <div className="mt-4 space-y-3">
            {doc.customSections.map((sec, idx) => (
              <div
                key={sec.id}
                className="space-y-2 rounded-2xl border border-brand-charcoal/12 bg-brand-cream/20 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        customSections: prev.customSections.map((s) =>
                          s.id === sec.id ? { ...s, title: e.target.value } : s
                        ),
                      }))
                    }
                    placeholder="Título del bloque (ej: Menú Infantil)"
                    className="min-h-10 min-w-0 flex-1 rounded-xl border border-brand-charcoal/20 bg-white px-3 text-sm font-bold"
                  />
                  <div className="flex shrink-0 items-center gap-1">
                    <label className="mr-1 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-brand-charcoal/15 bg-white px-2 py-1.5 text-[11px] font-bold">
                      <input
                        type="checkbox"
                        checked={sec.showInPdf}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            customSections: prev.customSections.map((s) =>
                              s.id === sec.id
                                ? { ...s, showInPdf: e.target.checked }
                                : s
                            ),
                          }))
                        }
                        className="size-3.5 accent-brand-gold"
                      />
                      PDF
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          customSections: moveItem(prev.customSections, idx, -1),
                        }))
                      }
                      disabled={idx === 0}
                      aria-label="Subir bloque"
                      className="flex size-8 items-center justify-center rounded-lg border border-brand-charcoal/15 bg-white disabled:opacity-30"
                    >
                      <IconArrowUp className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          customSections: moveItem(prev.customSections, idx, 1),
                        }))
                      }
                      disabled={idx === doc.customSections.length - 1}
                      aria-label="Bajar bloque"
                      className="flex size-8 items-center justify-center rounded-lg border border-brand-charcoal/15 bg-white disabled:opacity-30"
                    >
                      <IconArrowDown className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          customSections: prev.customSections.filter(
                            (s) => s.id !== sec.id
                          ),
                        }))
                      }
                      aria-label="Eliminar bloque"
                      className="flex size-8 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                    >
                      <IconTrash className="size-3.5" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={sec.content}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      customSections: prev.customSections.map((s) =>
                        s.id === sec.id ? { ...s, content: e.target.value } : s
                      ),
                    }))
                  }
                  placeholder="Describe aquí el detalle del bloque..."
                  className="w-full rounded-xl border border-brand-charcoal/20 bg-white px-3 py-2 text-xs leading-relaxed"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Alcance Personalizado (Incluye / No incluye) */}
      <section className="space-y-4 rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Alcance (Qué Incluye / No Incluye)
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              Agrega puntos propios o reemplaza la lista automática por una 100% redactada por ti.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                scope: { ...prev.scope, mode: "auto_plus_custom" },
              }))
            }
            className={`min-h-10 rounded-xl border px-3 text-xs font-bold transition ${
              doc.scope.mode === "auto_plus_custom"
                ? "border-brand-charcoal bg-brand-charcoal text-brand-gold"
                : "border-brand-charcoal/15 bg-brand-cream/25 text-brand-charcoal"
            }`}
          >
            Automático + propios
          </button>
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                scope: { ...prev.scope, mode: "custom_only" },
              }))
            }
            className={`min-h-10 rounded-xl border px-3 text-xs font-bold transition ${
              doc.scope.mode === "custom_only"
                ? "border-brand-charcoal bg-brand-charcoal text-brand-gold"
                : "border-brand-charcoal/15 bg-brand-cream/25 text-brand-charcoal"
            }`}
          >
            100% manual
          </button>
        </div>

        {doc.scope.mode === "auto_plus_custom" &&
          (breakdown.includedList.length > 0 || breakdown.notIncludedList.length > 0) && (
            <button
              type="button"
              onClick={copyAutoScopeToManual}
              className="w-full rounded-xl border border-brand-gold/50 bg-brand-cream/45 px-3 py-2 text-xs font-bold text-brand-charcoal transition hover:bg-brand-cream"
            >
              Copiar lista automática actual para editarla línea por línea →
            </button>
          )}

        {/* Included list editor */}
        <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
          <h3 className="ctz-subheading font-bold text-emerald-900">
            {doc.scope.mode === "custom_only"
              ? "El servicio incluye (manual)"
              : "Puntos adicionales en Incluye"}
          </h3>
          {doc.scope.customIncluded.map((txt, idx) => (
            <div key={`inc-${idx}`} className="flex items-center gap-1.5">
              <span className="flex-1 rounded-lg bg-white px-2.5 py-1.5 text-xs text-brand-charcoal">
                {txt}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    scope: {
                      ...prev.scope,
                      customIncluded: moveItem(prev.scope.customIncluded, idx, -1),
                    },
                  }))
                }
                disabled={idx === 0}
                aria-label="Subir ítem incluido"
                className="flex size-7 items-center justify-center rounded-lg border border-brand-charcoal/15 bg-white disabled:opacity-30"
              >
                <IconArrowUp className="size-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    scope: {
                      ...prev.scope,
                      customIncluded: prev.scope.customIncluded.filter((_, i) => i !== idx),
                    },
                  }))
                }
                aria-label="Eliminar ítem incluido"
                className="flex size-7 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
              >
                <IconTrash className="size-3.5" />
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <input
              type="text"
              value={newInclude}
              onChange={(e) => setNewInclude(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addScopeBullet("customIncluded", newInclude);
                }
              }}
              placeholder="Ej: Montaje el día anterior incluido"
              className="min-h-10 min-w-0 flex-1 rounded-xl border border-brand-charcoal/20 bg-white px-3 text-xs"
            />
            <button
              type="button"
              onClick={() => addScopeBullet("customIncluded", newInclude)}
              className="min-h-10 rounded-xl bg-brand-charcoal px-3 text-xs font-bold text-brand-gold"
            >
              Agregar
            </button>
          </div>
        </div>

        {/* Not included list editor */}
        <div className="space-y-2 rounded-xl border border-brand-charcoal/12 bg-brand-cream/30 p-3">
          <h3 className="ctz-subheading font-bold text-brand-charcoal">
            {doc.scope.mode === "custom_only"
              ? "No incluye (manual)"
              : "Puntos adicionales en No Incluye"}
          </h3>
          {doc.scope.customNotIncluded.map((txt, idx) => (
            <div key={`ninc-${idx}`} className="flex items-center gap-1.5">
              <span className="flex-1 rounded-lg bg-white px-2.5 py-1.5 text-xs text-brand-charcoal">
                {txt}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    scope: {
                      ...prev.scope,
                      customNotIncluded: moveItem(prev.scope.customNotIncluded, idx, -1),
                    },
                  }))
                }
                disabled={idx === 0}
                aria-label="Subir ítem no incluido"
                className="flex size-7 items-center justify-center rounded-lg border border-brand-charcoal/15 bg-white disabled:opacity-30"
              >
                <IconArrowUp className="size-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    scope: {
                      ...prev.scope,
                      customNotIncluded: prev.scope.customNotIncluded.filter(
                        (_, i) => i !== idx
                      ),
                    },
                  }))
                }
                aria-label="Eliminar ítem no incluido"
                className="flex size-7 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
              >
                <IconTrash className="size-3.5" />
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <input
              type="text"
              value={newNotInclude}
              onChange={(e) => setNewNotInclude(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addScopeBullet("customNotIncluded", newNotInclude);
                }
              }}
              placeholder="Ej: Permisos municipales / música en vivo"
              className="min-h-10 min-w-0 flex-1 rounded-xl border border-brand-charcoal/20 bg-white px-3 text-xs"
            />
            <button
              type="button"
              onClick={() => addScopeBullet("customNotIncluded", newNotInclude)}
              className="min-h-10 rounded-xl bg-brand-charcoal px-3 text-xs font-bold text-brand-gold"
            >
              Agregar
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
