"use client";

import React, { useState } from "react";
import {
  EXTRA_GROUPS,
  EXTRAS_CATALOG,
  TRAVEL_ZONE_OPTIONS,
  VENUES_CATALOG,
} from "@/lib/cotizador/catalog";
import { calculateSuggestedStaffing } from "@/lib/cotizador/calculator";
import { formatClp } from "@/lib/cotizador/schema";
import type {
  ExtraGroupId,
  QuoteBreakdown,
  QuoteDocumentV1,
  TravelZone,
} from "@/lib/cotizador/types";
import {
  IconAlert,
  IconChevronDown,
  IconMinus,
  IconPlus,
  IconRotateCcw,
  IconTrash,
} from "./Icons";

interface ExtrasTabProps {
  doc: QuoteDocumentV1;
  breakdown: QuoteBreakdown;
  onChange: (updater: (prev: QuoteDocumentV1) => QuoteDocumentV1) => void;
  onJumpToCustom: () => void;
}

const STAFF_ROLES = [
  { key: "chefAsador", label: "Chef asador" },
  { key: "cocineros", label: "Cocineros" },
  { key: "copero", label: "Copero" },
  { key: "garzones", label: "Garzones" },
  { key: "barman", label: "Barman" },
  { key: "ayudanteBarman", label: "Ayudante barman" },
  { key: "encargadoSalon", label: "Encargado de salón" },
] as const;

export default function ExtrasTab({
  doc,
  breakdown,
  onChange,
  onJumpToCustom,
}: ExtrasTabProps) {
  const [openGroups, setOpenGroups] = useState<ExtraGroupId[]>([
    "barra",
    "infraestructura",
  ]);
  const [newCustomName, setNewCustomName] = useState("");
  const [newCustomPrice, setNewCustomPrice] = useState("");
  const [newCustomQty, setNewCustomQty] = useState("1");

  const activeVenue =
    VENUES_CATALOG.find((v) => v.id === doc.venue.venueId) ?? VENUES_CATALOG[0];

  const getExtraEntry = (id: string) =>
    doc.extras.find((e) => e.id === id);

  const getExtraQty = (id: string) => getExtraEntry(id)?.qty ?? 0;

  const setExtraQty = (id: string, nextQty: number) => {
    const qty = Math.max(0, Math.min(99, Math.round(nextQty)));
    onChange((prev) => {
      const existing = prev.extras.find((e) => e.id === id);
      const others = prev.extras.filter((e) => e.id !== id);
      if (qty === 0) return { ...prev, extras: others };
      return {
        ...prev,
        extras: [
          ...others,
          existing ? { ...existing, qty } : { id, qty },
        ],
      };
    });
  };

  const setExtraCustomPrice = (id: string, customUnitPrice: number | undefined) => {
    onChange((prev) => ({
      ...prev,
      extras: prev.extras.map((e) => {
        if (e.id !== id) return e;
        if (customUnitPrice === undefined) {
          return { id: e.id, qty: e.qty };
        }
        return { ...e, customUnitPrice: Math.max(0, Math.round(customUnitPrice)) };
      }),
    }));
  };

  const toggleGroup = (groupId: ExtraGroupId) => {
    setOpenGroups((prev) =>
      prev.includes(groupId)
        ? prev.filter((g) => g !== groupId)
        : [...prev, groupId]
    );
  };

  const addCustomItem = () => {
    const name = newCustomName.trim();
    const unitPrice = Math.max(0, Math.round(Number(newCustomPrice) || 0));
    const qty = Math.max(1, Number(newCustomQty) || 1);
    if (!name) return;
    onChange((prev) => ({
      ...prev,
      customItems: [
        ...prev.customItems,
        {
          id: `c-${Date.now().toString(36)}`,
          name,
          category: "adicionales",
          billingMode: "fixed",
          qty,
          unitLabel: "u.",
          unitPrice,
          enabled: true,
        },
      ],
    }));
    setNewCustomName("");
    setNewCustomPrice("");
    setNewCustomQty("1");
  };

  const selectTravelZone = (zoneId: TravelZone) => {
    const opt = TRAVEL_ZONE_OPTIONS.find((z) => z.id === zoneId);
    onChange((prev) => ({
      ...prev,
      logistics: {
        ...prev.logistics,
        travelZone: zoneId,
        travelFee:
          zoneId === "personalizado"
            ? prev.logistics.travelFee
            : opt?.defaultFee ?? 0,
      },
    }));
  };

  const toggleAutoStaff = () => {
    const suggested = calculateSuggestedStaffing(doc);
    onChange((prev) => ({
      ...prev,
      staffing: prev.staffing.autoCalculate
        ? { ...suggested, autoCalculate: false }
        : { ...prev.staffing, autoCalculate: true },
    }));
  };

  return (
    <div className="space-y-5">
      {/* Venues en convenio */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Venues / Centros de Eventos en Convenio
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              Tarifas del tarifario oficial 2026–2027 calculadas según {doc.event.pax} PAX.
            </p>
          </div>
          {doc.venue.venueId !== "none" && (
            <span className="cotizador-tabular rounded-full bg-brand-charcoal px-3 py-1 text-xs font-bold text-brand-gold">
              {formatClp(breakdown.venueResult.price)}
            </span>
          )}
        </div>

        <div className="space-y-3">
          <select
            aria-label="Seleccionar centro de eventos"
            value={doc.venue.venueId}
            onChange={(e) => {
              const nextVenue =
                VENUES_CATALOG.find((v) => v.id === e.target.value) ??
                VENUES_CATALOG[0];
              onChange((prev) => ({
                ...prev,
                venue: {
                  venueId: nextVenue.id,
                  optionId: nextVenue.options[0].id,
                  customPrice: null,
                },
              }));
            }}
            className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 bg-white px-3.5 text-sm font-medium focus:border-brand-gold focus:outline-none"
          >
            {VENUES_CATALOG.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.location})
              </option>
            ))}
          </select>

          {activeVenue.id !== "none" && (
            <div className="space-y-3 rounded-xl bg-brand-cream/45 p-3.5">
              <p className="text-xs leading-relaxed text-brand-charcoal/80">
                {activeVenue.description}
              </p>

              {activeVenue.options.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {activeVenue.options.map((opt) => {
                    const active = doc.venue.optionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            venue: {
                              ...prev.venue,
                              optionId: opt.id,
                              customPrice: null,
                            },
                          }))
                        }
                        className={`min-h-9 rounded-lg border px-3 text-xs font-bold transition ${
                          active
                            ? "border-brand-charcoal bg-brand-charcoal text-brand-gold"
                            : "border-brand-charcoal/15 bg-white text-brand-charcoal"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {breakdown.venueResult.warning && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                  <IconAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  <span>{breakdown.venueResult.warning}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs font-semibold text-brand-charcoal/70">
                  Override precio venue (opcional):
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={10000}
                  placeholder={String(breakdown.venueResult.price)}
                  value={doc.venue.customPrice ?? ""}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      venue: {
                        ...prev.venue,
                        customPrice:
                          e.target.value === ""
                            ? null
                            : Math.max(0, Math.round(Number(e.target.value) || 0)),
                      },
                    }))
                  }
                  className="cotizador-tabular min-h-10 w-36 rounded-lg border border-brand-charcoal/20 bg-white px-3 text-right text-sm font-bold"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Servicios adicionales agrupados */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Servicios Adicionales (Tarifario Oficial)
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              Puedes editar el precio unitario de cualquier adicional seleccionado.
            </p>
          </div>
          <span className="cotizador-tabular rounded-full bg-brand-cream px-3 py-1 text-xs font-bold text-brand-charcoal">
            {formatClp(breakdown.categoryTotals.adicionales)}
          </span>
        </div>

        <div className="space-y-2.5">
          {EXTRA_GROUPS.map((group) => {
            const items = EXTRAS_CATALOG.filter((e) => e.group === group.id);
            const open = openGroups.includes(group.id);
            const groupTotal = items.reduce((acc, item) => {
              const entry = getExtraEntry(item.id);
              if (!entry || entry.qty <= 0) return acc;
              const price =
                entry.customUnitPrice !== undefined
                  ? entry.customUnitPrice
                  : item.unitPrice;
              return acc + price * entry.qty;
            }, 0);
            const activeCount = items.reduce(
              (acc, item) => acc + (getExtraQty(item.id) > 0 ? 1 : 0),
              0
            );

            return (
              <div
                key={group.id}
                className="overflow-hidden rounded-xl border border-brand-charcoal/12"
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between gap-3 bg-brand-cream/35 px-3.5 py-3 text-left"
                >
                  <div>
                    <span className="text-sm font-bold text-brand-charcoal">
                      {group.label}
                    </span>
                    {activeCount > 0 && (
                      <span className="ml-2 rounded-full bg-brand-charcoal px-2 py-0.5 text-[10px] font-bold text-brand-gold">
                        {activeCount}
                      </span>
                    )}
                    <p className="text-[11px] text-brand-charcoal/65">
                      {group.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {groupTotal > 0 && (
                      <span className="cotizador-tabular text-xs font-extrabold text-brand-charcoal">
                        {formatClp(groupTotal)}
                      </span>
                    )}
                    <IconChevronDown
                      className={`size-4 text-brand-charcoal/60 transition-transform ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </button>

                {open && (
                  <div className="divide-y divide-brand-charcoal/8 bg-white">
                    {items.map((item) => {
                      const entry = getExtraEntry(item.id);
                      const qty = entry?.qty ?? 0;
                      const effectivePrice =
                        entry?.customUnitPrice !== undefined
                          ? entry.customUnitPrice
                          : item.unitPrice;
                      return (
                        <div
                          key={item.id}
                          className={`space-y-2 px-3.5 py-3 ${
                            qty > 0 ? "bg-brand-cream/30" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-brand-charcoal sm:text-sm">
                                {item.name}
                              </p>
                              <p className="mt-0.5 text-[11px] leading-snug text-brand-charcoal/65">
                                {item.detail}
                              </p>
                              <p className="cotizador-tabular mt-1 text-xs font-bold text-brand-charcoal/85">
                                {formatClp(effectivePrice)} / {item.unitLabel}
                                {entry?.customUnitPrice !== undefined && (
                                  <span className="ml-1.5 rounded bg-brand-gold/30 px-1.5 py-0.5 text-[10px]">
                                    Editado
                                  </span>
                                )}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setExtraQty(item.id, qty - 1)}
                                disabled={qty === 0}
                                aria-label={`Quitar ${item.name}`}
                                className="flex size-9 items-center justify-center rounded-lg border border-brand-charcoal/20 bg-white disabled:opacity-35"
                              >
                                <IconMinus />
                              </button>
                              <span className="cotizador-tabular w-7 text-center text-sm font-extrabold">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => setExtraQty(item.id, qty + 1)}
                                aria-label={`Agregar ${item.name}`}
                                className="flex size-9 items-center justify-center rounded-lg border border-brand-gold bg-brand-gold/25 text-brand-charcoal"
                              >
                                <IconPlus />
                              </button>
                            </div>
                          </div>

                          {qty > 0 && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <span className="text-[11px] font-semibold text-brand-charcoal/65">
                                Precio unitario:
                              </span>
                              <input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                step={5000}
                                value={effectivePrice}
                                onChange={(e) =>
                                  setExtraCustomPrice(
                                    item.id,
                                    Math.max(0, Math.round(Number(e.target.value) || 0))
                                  )
                                }
                                aria-label={`Precio personalizado ${item.name}`}
                                className="cotizador-tabular min-h-8 w-28 rounded-lg border border-brand-charcoal/20 bg-white px-2 text-right text-xs font-bold"
                              />
                              {entry?.customUnitPrice !== undefined && (
                                <button
                                  type="button"
                                  onClick={() => setExtraCustomPrice(item.id, undefined)}
                                  className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-brand-charcoal/15 bg-white px-2 text-[11px] font-semibold text-brand-charcoal/75 hover:bg-brand-cream"
                                >
                                  <IconRotateCcw className="size-3" />
                                  <span>Tarifario ({formatClp(item.unitPrice)})</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Ítems personalizados (alta rápida) */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="ctz-heading font-bold text-brand-charcoal">
            Ítems Personalizados (Alta rápida)
          </h2>
          <button
            type="button"
            onClick={onJumpToCustom}
            className="text-xs font-bold text-brand-charcoal underline underline-offset-4 hover:text-brand-ochre"
          >
            Editar partidas avanzadas en A medida →
          </button>
        </div>
        <p className="mb-3 text-xs text-brand-charcoal/65">
          Agrega extras fuera del catálogo (ej. Generador 7.8 kW, 70 kg Hielo en escama).
        </p>

        {doc.customItems.length > 0 && (
          <div className="mb-4 space-y-2">
            {doc.customItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-brand-charcoal/12 bg-brand-cream/30 px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-brand-charcoal sm:text-sm">
                    {item.name}
                    {item.enabled === false && (
                      <span className="ml-2 rounded bg-gray-200 px-1.5 py-0.5 text-[10px]">
                        Desactivada
                      </span>
                    )}
                  </p>
                  <p className="cotizador-tabular text-[11px] text-brand-charcoal/70">
                    {item.billingMode === "percent"
                      ? `${item.unitPrice}% del subtotal`
                      : item.billingMode === "per_pax"
                      ? `${doc.event.pax} PAX × ${formatClp(item.unitPrice)}`
                      : `${item.qty} ${item.unitLabel || "u."} × ${formatClp(item.unitPrice)}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      customItems: prev.customItems.filter((c) => c.id !== item.id),
                    }))
                  }
                  aria-label={`Eliminar ${item.name}`}
                  className="flex size-9 items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                >
                  <IconTrash />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_72px_130px_auto]">
          <input
            type="text"
            value={newCustomName}
            onChange={(e) => setNewCustomName(e.target.value)}
            placeholder="Ej: Generador 7.8 kW"
            className="min-h-11 rounded-xl border border-brand-charcoal/20 px-3 text-sm"
          />
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={newCustomQty}
            onChange={(e) => setNewCustomQty(e.target.value)}
            placeholder="Cant."
            aria-label="Cantidad ítem personalizado"
            className="cotizador-tabular min-h-11 rounded-xl border border-brand-charcoal/20 px-3 text-center text-sm"
          />
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={5000}
            value={newCustomPrice}
            onChange={(e) => setNewCustomPrice(e.target.value)}
            placeholder="Precio CLP"
            aria-label="Precio unitario CLP"
            className="cotizador-tabular min-h-11 rounded-xl border border-brand-charcoal/20 px-3 text-right text-sm"
          />
          <button
            type="button"
            onClick={addCustomItem}
            disabled={!newCustomName.trim()}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl bg-brand-charcoal px-4 text-xs font-bold text-brand-gold disabled:opacity-40"
          >
            <IconPlus />
            <span>Agregar</span>
          </button>
        </div>
      </section>

      {/* Traslado y Logística */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="ctz-heading mb-1 font-bold text-brand-charcoal">
          Traslado y Logística
        </h2>
        <p className="mb-3 text-xs text-brand-charcoal/65">
          El tarifario base aplica al Gran Concepción. Suma flete y viáticos fuera del radio urbano.
        </p>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TRAVEL_ZONE_OPTIONS.map((z) => {
            const active = doc.logistics.travelZone === z.id;
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => selectTravelZone(z.id)}
                className={`rounded-xl border p-2.5 text-left text-xs transition ${
                  active
                    ? "border-brand-charcoal bg-brand-charcoal text-brand-gold"
                    : "border-brand-charcoal/15 bg-brand-cream/25 text-brand-charcoal"
                }`}
              >
                <span className="block font-bold">{z.label}</span>
                {z.id !== "personalizado" && (
                  <span className="cotizador-tabular mt-0.5 block opacity-80">
                    {formatClp(z.defaultFee)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="ctz-travel-fee" className="text-xs font-semibold text-brand-charcoal/75">
              Recargo traslado (CLP)
            </label>
            <input
              id="ctz-travel-fee"
              type="number"
              inputMode="numeric"
              min={0}
              step={10000}
              value={doc.logistics.travelFee}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  logistics: {
                    ...prev.logistics,
                    travelZone: "personalizado",
                    travelFee: Math.max(0, Math.round(Number(e.target.value) || 0)),
                  },
                }))
              }
              className="cotizador-tabular min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm font-bold"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ctz-travel-notes" className="text-xs font-semibold text-brand-charcoal/75">
              Detalle traslado / viáticos
            </label>
            <input
              id="ctz-travel-notes"
              type="text"
              value={doc.logistics.travelNotes}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  logistics: { ...prev.logistics, travelNotes: e.target.value },
                }))
              }
              placeholder="Ej: Camión + estadía equipo 1 noche"
              className="min-h-11 w-full rounded-xl border border-brand-charcoal/20 px-3 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Equipo Humano */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Dotación de Personal ({breakdown.totalStaff} personas)
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              Se sugiere automáticamente según PAX, formato, cordero y barra.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleAutoStaff}
            className={`min-h-9 rounded-full border px-3.5 text-xs font-bold transition ${
              doc.staffing.autoCalculate
                ? "border-brand-gold bg-brand-gold/30 text-brand-charcoal"
                : "border-brand-charcoal/20 bg-white text-brand-charcoal/80"
            }`}
          >
            {doc.staffing.autoCalculate ? "Auto (activar manual)" : "Manual (volver a auto)"}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {STAFF_ROLES.map((role) => {
            const val = breakdown.staffing[role.key];
            return (
              <div
                key={role.key}
                className="flex items-center justify-between rounded-xl border border-brand-charcoal/10 bg-brand-cream/25 px-3 py-2"
              >
                <span className="text-xs font-semibold text-brand-charcoal">
                  {role.label}
                </span>
                {doc.staffing.autoCalculate ? (
                  <span className="cotizador-tabular rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-brand-charcoal">
                    {val}
                  </span>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          staffing: {
                            ...prev.staffing,
                            [role.key]: Math.max(0, prev.staffing[role.key] - 1),
                          },
                        }))
                      }
                      className="flex size-8 items-center justify-center rounded-lg border border-brand-charcoal/20 bg-white"
                      aria-label={`Restar ${role.label}`}
                    >
                      <IconMinus />
                    </button>
                    <span className="cotizador-tabular w-6 text-center text-xs font-extrabold">
                      {val}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          staffing: {
                            ...prev.staffing,
                            [role.key]: Math.min(50, prev.staffing[role.key] + 1),
                          },
                        }))
                      }
                      className="flex size-8 items-center justify-center rounded-lg border border-brand-charcoal/20 bg-white"
                      aria-label={`Sumar ${role.label}`}
                    >
                      <IconPlus />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
