"use client";

import React, { useMemo, useState } from "react";
import {
  COCKTAIL_CATEGORIES,
  COLD_SIDES,
  DESSERTS_CATALOG,
  FORMAT_CATALOG,
  HOT_SIDES,
  MEAT_CUTS,
  MEDITERRANEA_DESCRIPTION,
  MESON_CAMPESTRE_DESCRIPTION,
  MOCKTAILS_DESCRIPTION,
  SPIRITS_CATALOG,
  TRASNOCHE_CATALOG,
} from "@/lib/cotizador/catalog";
import { formatClp } from "@/lib/cotizador/schema";
import type {
  DrinksMode,
  QuoteBreakdown,
  QuoteDocumentV1,
  TablewareMode,
} from "@/lib/cotizador/types";
import { IconChevronDown, IconMinus, IconPlus, IconSearch, IconX } from "./Icons";

interface MenuTabProps {
  doc: QuoteDocumentV1;
  breakdown: QuoteBreakdown;
  onChange: (updater: (prev: QuoteDocumentV1) => QuoteDocumentV1) => void;
}

function toggleString(list: string[], value: string): string[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

function CustomChipAdder({
  placeholder,
  onAdd,
}: {
  placeholder: string;
  onAdd: (value: string) => void;
}) {
  const [val, setVal] = useState("");
  const submit = () => {
    const trimmed = val.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setVal("");
  };
  return (
    <div className="mt-2.5 flex gap-2">
      <input
        type="text"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={placeholder}
        className="min-h-9 min-w-0 flex-1 rounded-xl border border-brand-charcoal/20 bg-brand-cream/20 px-3 text-xs focus:border-brand-gold focus:bg-white focus:outline-none"
      />
      <button
        type="button"
        onClick={submit}
        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl bg-brand-charcoal px-3 text-xs font-bold text-brand-gold"
      >
        <IconPlus className="size-3.5" />
        <span>Agregar</span>
      </button>
    </div>
  );
}

function ToggleSwitch({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
        checked ? "bg-brand-gold" : "bg-brand-charcoal/20"
      }`}
    >
      <span
        className={`inline-block size-5 transform rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function mergeCatalogAndCustom(
  catalog: readonly string[],
  selected: string[]
): string[] {
  const extras = selected.filter((s) => !catalog.includes(s));
  return [...catalog, ...extras];
}

export default function MenuTab({ doc, breakdown, onChange }: MenuTabProps) {
  const [cocktailOpen, setCocktailOpen] = useState(false);
  const [cocktailQuery, setCocktailQuery] = useState("");
  const [openCategories, setOpenCategories] = useState<string[]>([
    "ceviches",
    "brochetas",
  ]);

  const formatDef =
    FORMAT_CATALOG.find((f) => f.id === doc.format) ?? FORMAT_CATALOG[0];
  const isMalon = doc.format === "coctel_malon";
  const isLibre = doc.format === "libre";
  const cocktailEnabled = isMalon || doc.menu.cocktail.enabled;
  const customCocktailItems = doc.menu.cocktail.customItems ?? [];

  const filteredCategories = useMemo(() => {
    const q = cocktailQuery.trim().toLowerCase();
    if (!q) return COCKTAIL_CATEGORIES;
    return COCKTAIL_CATEGORIES.map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          cat.label.toLowerCase().includes(q)
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [cocktailQuery]);

  const suggestSix = () => {
    onChange((prev) => ({
      ...prev,
      menu: {
        ...prev.menu,
        cocktail: {
          ...prev.menu.cocktail,
          enabled: true,
          selectedItems: [
            "cev_salmon",
            "bro_camaron_tempura",
            "bru_damasco_serrano",
            "emp_mechada_queso",
            "gre_pastelera_ave",
            "qui_espinaca_queso",
          ],
        },
      },
    }));
  };

  const setDrinksMode = (mode: DrinksMode) => {
    onChange((prev) => ({
      ...prev,
      menu: {
        ...prev.menu,
        drinks: { ...prev.menu.drinks, mode },
      },
    }));
  };

  const setTableware = (tableware: TablewareMode) => {
    onChange((prev) => ({
      ...prev,
      menu: { ...prev.menu, tableware },
    }));
  };

  const allMeatCuts = mergeCatalogAndCustom(MEAT_CUTS, doc.menu.selectedCuts);
  const allHotSides = mergeCatalogAndCustom(HOT_SIDES, doc.menu.hotSides);
  const allColdSides = mergeCatalogAndCustom(COLD_SIDES, doc.menu.coldSides);
  const allDesserts = mergeCatalogAndCustom(
    DESSERTS_CATALOG,
    doc.menu.desserts.selectedItems
  );
  const allSpirits = mergeCatalogAndCustom(
    SPIRITS_CATALOG,
    doc.menu.drinks.selectedSpirits
  );
  const allTrasnoche = mergeCatalogAndCustom(
    TRASNOCHE_CATALOG,
    doc.menu.trasnoche.items
  );

  return (
    <div className="space-y-5">
      {isLibre && (
        <div className="rounded-2xl border border-brand-gold/40 bg-brand-cream/70 px-4 py-3 text-xs leading-relaxed text-brand-charcoal">
          <strong>Modo libre:</strong> puedes combinar módulos del catálogo aquí abajo con tus partidas personalizadas en la pestaña <strong>A medida</strong>. Todo lo que dejes apagado no suma cobro ni aparece en el PDF.
        </div>
      )}

      {/* Cóctel & Bocados */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              {isMalon ? "Cóctel Malón (Obligatorio)" : "Recepción y Cóctel (Bocados)"}
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              {formatClp(doc.pricing.bocadoUnitPrice)} por bocado ·{" "}
              <span className="cotizador-tabular font-semibold text-brand-charcoal">
                {breakdown.totalBocados} bocados totales
              </span>
            </p>
          </div>
          {!isMalon && (
            <ToggleSwitch
              checked={doc.menu.cocktail.enabled}
              label="Activar recepción y cóctel"
              onToggle={() =>
                onChange((prev) => ({
                  ...prev,
                  menu: {
                    ...prev.menu,
                    cocktail: {
                      ...prev.menu.cocktail,
                      enabled: !prev.menu.cocktail.enabled,
                    },
                  },
                }))
              }
            />
          )}
        </div>

        {cocktailEnabled && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "6 / PAX", mode: "per_pax" as const, perPax: 6 },
                { label: "8 / PAX (Ext.)", mode: "per_pax" as const, perPax: 8 },
                { label: "10 / PAX (Flor)", mode: "per_pax" as const, perPax: 10 },
                { label: "Total fijo", mode: "fixed_total" as const, perPax: 8 },
              ].map((preset) => {
                const active =
                  preset.mode === "fixed_total"
                    ? doc.menu.cocktail.mode === "fixed_total"
                    : doc.menu.cocktail.mode === "per_pax" &&
                      doc.menu.cocktail.bocadosPerPax === preset.perPax;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        menu: {
                          ...prev.menu,
                          cocktail: {
                            ...prev.menu.cocktail,
                            mode: preset.mode,
                            bocadosPerPax:
                              preset.mode === "per_pax"
                                ? preset.perPax
                                : prev.menu.cocktail.bocadosPerPax,
                          },
                        },
                      }))
                    }
                    className={`min-h-10 rounded-xl border px-2 text-xs font-bold transition ${
                      active
                        ? "border-brand-charcoal bg-brand-charcoal text-brand-gold"
                        : "border-brand-charcoal/15 bg-brand-cream/30 text-brand-charcoal hover:bg-brand-cream"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {doc.menu.cocktail.mode === "per_pax" ? (
              <div className="flex items-center gap-3 rounded-xl bg-brand-cream/50 px-3 py-2.5">
                <span className="text-xs font-semibold text-brand-charcoal/80">
                  Bocados por persona:
                </span>
                <div className="ml-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        menu: {
                          ...prev.menu,
                          cocktail: {
                            ...prev.menu.cocktail,
                            bocadosPerPax: Math.max(1, prev.menu.cocktail.bocadosPerPax - 1),
                          },
                        },
                      }))
                    }
                    className="flex size-9 items-center justify-center rounded-lg border border-brand-charcoal/20 bg-white"
                    aria-label="Restar bocados por persona"
                  >
                    <IconMinus />
                  </button>
                  <span className="cotizador-tabular w-8 text-center text-sm font-extrabold">
                    {doc.menu.cocktail.bocadosPerPax}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        menu: {
                          ...prev.menu,
                          cocktail: {
                            ...prev.menu.cocktail,
                            bocadosPerPax: Math.min(30, prev.menu.cocktail.bocadosPerPax + 1),
                          },
                        },
                      }))
                    }
                    className="flex size-9 items-center justify-center rounded-lg border border-brand-charcoal/20 bg-white"
                    aria-label="Sumar bocados por persona"
                  >
                    <IconPlus />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-cream/50 px-3 py-2.5">
                <label
                  htmlFor="ctz-fixed-bocados"
                  className="text-xs font-semibold text-brand-charcoal/80"
                >
                  Total bocados (mín. 500 Malón):
                </label>
                <input
                  id="ctz-fixed-bocados"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={50}
                  value={doc.menu.cocktail.fixedTotalBocados}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      menu: {
                        ...prev.menu,
                        cocktail: {
                          ...prev.menu.cocktail,
                          fixedTotalBocados: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        },
                      },
                    }))
                  }
                  className="cotizador-tabular min-h-10 w-28 rounded-lg border border-brand-charcoal/20 bg-white px-3 text-right text-sm font-bold"
                />
              </div>
            )}

            {/* Bocados personalizados */}
            <div>
              {customCocktailItems.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {customCocktailItems.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1 rounded-full border border-brand-gold bg-brand-gold/25 px-3 py-1 text-xs font-semibold text-brand-charcoal"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            menu: {
                              ...prev.menu,
                              cocktail: {
                                ...prev.menu.cocktail,
                                customItems: (prev.menu.cocktail.customItems ?? []).filter(
                                  (x) => x !== item
                                ),
                              },
                            },
                          }))
                        }
                        aria-label={`Quitar ${item}`}
                        className="rounded-full hover:bg-black/10"
                      >
                        <IconX className="size-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <CustomChipAdder
                placeholder="Agregar bocado propio fuera de carta..."
                onAdd={(val) =>
                  onChange((prev) => ({
                    ...prev,
                    menu: {
                      ...prev.menu,
                      cocktail: {
                        ...prev.menu.cocktail,
                        customItems: Array.from(
                          new Set([...(prev.menu.cocktail.customItems ?? []), val])
                        ),
                      },
                    },
                  }))
                }
              />
            </div>

            {/* Selector carta 12 categorías */}
            <div className="rounded-xl border border-brand-charcoal/12 bg-brand-cream/25">
              <button
                type="button"
                onClick={() => setCocktailOpen((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left"
              >
                <div>
                  <span className="text-xs font-bold text-brand-charcoal">
                    Carta de Bocados (12 categorías)
                  </span>
                  <span className="ml-2 rounded-full bg-brand-gold/30 px-2 py-0.5 text-[11px] font-bold text-brand-charcoal">
                    {doc.menu.cocktail.selectedItems.length + customCocktailItems.length} elegidos
                  </span>
                </div>
                <IconChevronDown
                  className={`size-4 text-brand-charcoal/60 transition-transform ${
                    cocktailOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {cocktailOpen && (
                <div className="space-y-3 border-t border-brand-charcoal/10 p-3.5">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <IconSearch className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-charcoal/45" />
                      <input
                        type="search"
                        value={cocktailQuery}
                        onChange={(e) => setCocktailQuery(e.target.value)}
                        placeholder="Buscar bocado (salmón, camarón, macha...)"
                        className="min-h-10 w-full rounded-xl border border-brand-charcoal/20 bg-white pl-9 pr-3 text-sm focus:border-brand-gold focus:outline-none"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={suggestSix}
                        className="min-h-10 flex-1 rounded-xl border border-brand-gold bg-brand-gold/20 px-3 text-xs font-bold text-brand-charcoal sm:flex-none"
                      >
                        Sugerir 6
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            menu: {
                              ...prev.menu,
                              cocktail: { ...prev.menu.cocktail, selectedItems: [] },
                            },
                          }))
                        }
                        className="min-h-10 flex-1 rounded-xl border border-brand-charcoal/20 bg-white px-3 text-xs font-semibold text-brand-charcoal/75 sm:flex-none"
                      >
                        Limpiar
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {filteredCategories.map((cat) => {
                      const catExpanded =
                        cocktailQuery.trim().length > 0 ||
                        openCategories.includes(cat.id);
                      const selectedInCat = cat.items.filter((i) =>
                        doc.menu.cocktail.selectedItems.includes(i.id)
                      ).length;
                      return (
                        <div
                          key={cat.id}
                          className="overflow-hidden rounded-xl border border-brand-charcoal/10 bg-white"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenCategories((prev) => toggleString(prev, cat.id))
                            }
                            className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-bold text-brand-charcoal"
                          >
                            <span>
                              {cat.label}
                              {selectedInCat > 0 && (
                                <span className="ml-2 rounded-full bg-brand-charcoal px-1.5 py-0.5 text-[10px] text-brand-gold">
                                  {selectedInCat}
                                </span>
                              )}
                            </span>
                            <IconChevronDown
                              className={`size-3.5 text-brand-charcoal/50 transition-transform ${
                                catExpanded ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          {catExpanded && (
                            <div className="space-y-1.5 border-t border-brand-charcoal/8 px-3 py-2">
                              {cat.items.map((item) => {
                                const selected =
                                  doc.menu.cocktail.selectedItems.includes(item.id);
                                return (
                                  <label
                                    key={item.id}
                                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg p-2 text-xs transition ${
                                      selected
                                        ? "bg-brand-cream font-medium text-brand-charcoal"
                                        : "hover:bg-brand-cream/40 text-brand-charcoal/80"
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={selected}
                                      onChange={() =>
                                        onChange((prev) => ({
                                          ...prev,
                                          menu: {
                                            ...prev.menu,
                                            cocktail: {
                                              ...prev.menu.cocktail,
                                              selectedItems: toggleString(
                                                prev.menu.cocktail.selectedItems,
                                                item.id
                                              ),
                                            },
                                          },
                                        }))
                                      }
                                      className="mt-0.5 size-4 shrink-0 rounded accent-brand-gold"
                                    />
                                    <span className="leading-snug">{item.name}</span>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Estación Mediterránea */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Estación Mediterránea
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-brand-charcoal/65">
              {MEDITERRANEA_DESCRIPTION} (+{formatClp(doc.pricing.mediterraneaPerPax)}/PAX)
            </p>
          </div>
          <ToggleSwitch
            checked={doc.menu.mediterranea}
            label="Activar Estación Mediterránea"
            onToggle={() =>
              onChange((prev) => ({
                ...prev,
                menu: { ...prev.menu, mediterranea: !prev.menu.mediterranea },
              }))
            }
          />
        </div>
      </section>

      {/* Carnes a las Brasas & Cordero */}
      {!isMalon && (
        <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="ctz-heading font-bold text-brand-charcoal">
                Cortes a las Brasas y Cordero al Palo
              </h2>
              <p className="mt-0.5 text-xs text-brand-charcoal/65">
                Cálculo estimado de cárnicos para producción.
              </p>
            </div>
            <span className="cotizador-tabular rounded-full bg-brand-charcoal px-3 py-1 text-xs font-bold text-brand-gold">
              {breakdown.meatTotalKg} kg
              {breakdown.corderoTotalKg > 0 ? ` + ${breakdown.corderoTotalKg} kg cordero` : ""}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {[
              { label: "400 g/PAX", grams: 400, fixed: null },
              { label: "450 g/PAX (Estándar)", grams: 450, fixed: null },
              { label: "60 kg fijos", grams: 450, fixed: 60 },
            ].map((opt) => {
              const active =
                opt.fixed !== null
                  ? doc.menu.meatFixedTotalKg === opt.fixed
                  : doc.menu.meatFixedTotalKg === null &&
                    doc.menu.meatGramsPerPax === opt.grams;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      menu: {
                        ...prev.menu,
                        meatGramsPerPax: opt.grams,
                        meatFixedTotalKg: opt.fixed,
                      },
                    }))
                  }
                  className={`min-h-10 rounded-full border px-3.5 text-xs font-bold transition ${
                    active
                      ? "border-brand-charcoal bg-brand-charcoal text-brand-gold"
                      : "border-brand-charcoal/15 bg-brand-cream/30 text-brand-charcoal"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <input
              type="number"
              inputMode="decimal"
              min={0}
              placeholder="Kg fijo"
              value={doc.menu.meatFixedTotalKg ?? ""}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  menu: {
                    ...prev.menu,
                    meatFixedTotalKg:
                      e.target.value === ""
                        ? null
                        : Math.max(0, Number(e.target.value) || 0),
                  },
                }))
              }
              aria-label="Kg fijos de carne"
              className="cotizador-tabular min-h-10 w-24 rounded-full border border-brand-charcoal/20 px-3 text-center text-xs font-semibold"
            />
          </div>

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-brand-charcoal/75">
              Cortes incluidos ({doc.menu.selectedCuts.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {allMeatCuts.map((cut) => {
                const selected = doc.menu.selectedCuts.includes(cut);
                return (
                  <button
                    key={cut}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        menu: {
                          ...prev.menu,
                          selectedCuts: toggleString(prev.menu.selectedCuts, cut),
                        },
                      }))
                    }
                    className={`min-h-9 rounded-xl border px-3 py-1.5 text-left text-xs font-medium transition ${
                      selected
                        ? "border-brand-gold bg-brand-gold/25 font-semibold text-brand-charcoal"
                        : "border-brand-charcoal/12 bg-white text-brand-charcoal/70 hover:bg-brand-cream/40"
                    }`}
                  >
                    {cut}
                  </button>
                );
              })}
            </div>
            <CustomChipAdder
              placeholder="Agregar corte personalizado (ej: Asado de tira)..."
              onAdd={(val) =>
                onChange((prev) => ({
                  ...prev,
                  menu: {
                    ...prev.menu,
                    selectedCuts: Array.from(new Set([...prev.menu.selectedCuts, val])),
                  },
                }))
              }
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-gold/35 bg-brand-cream/55 p-3.5">
            <div>
              <p className="text-sm font-bold text-brand-charcoal">
                Cordero al Palo (15 kg c/u)
              </p>
              <p className="text-xs text-brand-charcoal/70">
                Texel o Suffolk a la leña · {formatClp(doc.pricing.corderoUnitPrice)} c/u
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    menu: {
                      ...prev.menu,
                      corderoCount: Math.max(0, prev.menu.corderoCount - 1),
                    },
                  }))
                }
                className="flex size-10 items-center justify-center rounded-xl border border-brand-charcoal/20 bg-white"
                aria-label="Quitar cordero al palo"
              >
                <IconMinus />
              </button>
              <span className="cotizador-tabular w-8 text-center text-base font-extrabold">
                {doc.menu.corderoCount}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    menu: {
                      ...prev.menu,
                      corderoCount: Math.min(20, prev.menu.corderoCount + 1),
                    },
                  }))
                }
                className="flex size-10 items-center justify-center rounded-xl border border-brand-charcoal/20 bg-white"
                aria-label="Agregar cordero al palo"
              >
                <IconPlus />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Acompañamientos */}
      {!isMalon && (
        <section className="space-y-4 rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="ctz-heading font-bold text-brand-charcoal">
                Mesón Campestre &ldquo;Con Todo&rdquo;
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-brand-charcoal/65">
                {MESON_CAMPESTRE_DESCRIPTION}
              </p>
            </div>
            <ToggleSwitch
              checked={doc.menu.mesonCampestre}
              label="Incluir Mesón Campestre"
              onToggle={() =>
                onChange((prev) => ({
                  ...prev,
                  menu: { ...prev.menu, mesonCampestre: !prev.menu.mesonCampestre },
                }))
              }
            />
          </div>

          <div className="border-t border-brand-charcoal/10 pt-4">
            <h3 className="ctz-subheading mb-2 font-bold text-brand-charcoal">
              Guarniciones Calientes
            </h3>
            <div className="flex flex-wrap gap-2">
              {allHotSides.map((side) => {
                const selected = doc.menu.hotSides.includes(side);
                return (
                  <button
                    key={side}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        menu: {
                          ...prev.menu,
                          hotSides: toggleString(prev.menu.hotSides, side),
                        },
                      }))
                    }
                    className={`min-h-9 rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                      selected
                        ? "border-brand-gold bg-brand-gold/25 font-semibold text-brand-charcoal"
                        : "border-brand-charcoal/12 bg-white text-brand-charcoal/70"
                    }`}
                  >
                    {side.split(" (")[0]}
                  </button>
                );
              })}
            </div>
            <CustomChipAdder
              placeholder="Agregar guarnición caliente propia..."
              onAdd={(val) =>
                onChange((prev) => ({
                  ...prev,
                  menu: {
                    ...prev.menu,
                    hotSides: Array.from(new Set([...prev.menu.hotSides, val])),
                  },
                }))
              }
            />
          </div>

          <div>
            <h3 className="ctz-subheading mb-2 font-bold text-brand-charcoal">
              Ensaladas Frías
            </h3>
            <div className="flex flex-wrap gap-2">
              {allColdSides.map((side) => {
                const selected = doc.menu.coldSides.includes(side);
                return (
                  <button
                    key={side}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        menu: {
                          ...prev.menu,
                          coldSides: toggleString(prev.menu.coldSides, side),
                        },
                      }))
                    }
                    className={`min-h-9 rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                      selected
                        ? "border-brand-gold bg-brand-gold/25 font-semibold text-brand-charcoal"
                        : "border-brand-charcoal/12 bg-white text-brand-charcoal/70"
                    }`}
                  >
                    {side.split(" (")[0]}
                  </button>
                );
              })}
            </div>
            <CustomChipAdder
              placeholder="Agregar ensalada propia..."
              onAdd={(val) =>
                onChange((prev) => ({
                  ...prev,
                  menu: {
                    ...prev.menu,
                    coldSides: Array.from(new Set([...prev.menu.coldSides, val])),
                  },
                }))
              }
            />
          </div>
        </section>
      )}

      {/* Postres & Café */}
      <section className="space-y-4 rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Mesa Dulce / Postres
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              +{formatClp(doc.pricing.postresPerPax)}/PAX ·{" "}
              {doc.menu.desserts.selectedItems.length} variedades seleccionadas
            </p>
          </div>
          <ToggleSwitch
            checked={doc.menu.desserts.enabled}
            label="Activar Mesa Dulce / Postres"
            onToggle={() =>
              onChange((prev) => ({
                ...prev,
                menu: {
                  ...prev.menu,
                  desserts: {
                    ...prev.menu.desserts,
                    enabled: !prev.menu.desserts.enabled,
                  },
                },
              }))
            }
          />
        </div>

        {doc.menu.desserts.enabled && (
          <div>
            <div className="flex flex-wrap gap-2">
              {allDesserts.map((d) => {
                const selected = doc.menu.desserts.selectedItems.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        menu: {
                          ...prev.menu,
                          desserts: {
                            ...prev.menu.desserts,
                            selectedItems: toggleString(prev.menu.desserts.selectedItems, d),
                          },
                        },
                      }))
                    }
                    className={`min-h-9 rounded-xl border px-3 py-1.5 text-xs transition ${
                      selected
                        ? "border-brand-gold bg-brand-gold/25 font-semibold text-brand-charcoal"
                        : "border-brand-charcoal/12 bg-white text-brand-charcoal/70"
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
            <CustomChipAdder
              placeholder="Agregar postre personalizado..."
              onAdd={(val) =>
                onChange((prev) => ({
                  ...prev,
                  menu: {
                    ...prev.menu,
                    desserts: {
                      ...prev.menu.desserts,
                      selectedItems: Array.from(
                        new Set([...prev.menu.desserts.selectedItems, val])
                      ),
                    },
                  },
                }))
              }
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-brand-charcoal/10 pt-4">
          <div>
            <p className="text-sm font-bold text-brand-charcoal">
              Estación de Café, Té e Infusiones
            </p>
            <p className="text-xs text-brand-charcoal/65">
              +{formatClp(doc.pricing.cafePerPax)}/PAX
            </p>
          </div>
          <ToggleSwitch
            checked={doc.menu.coffeeStation}
            label="Activar estación de café y té"
            onToggle={() =>
              onChange((prev) => ({
                ...prev,
                menu: { ...prev.menu, coffeeStation: !prev.menu.coffeeStation },
              }))
            }
          />
        </div>
      </section>

      {/* Bebestibles & Barra */}
      <section className="space-y-4 rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div>
          <h2 className="ctz-heading font-bold text-brand-charcoal">
            Bebestibles y Barra
          </h2>
          <p className="mt-0.5 text-xs text-brand-charcoal/65">
            Cambia al instante entre bebidas del cliente, solo barra o barra completa.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {[
            { id: "cliente" as const, title: "Cliente provee", sub: "$0 · Sin barra" },
            {
              id: "solo_servicio" as const,
              title: "Solo barra + barman",
              sub: `${formatClp(doc.pricing.barraSoloServicioFixed)} fijo`,
            },
            {
              id: "barra_completa" as const,
              title: "Barra completa",
              sub: `${formatClp(doc.pricing.barraSoloServicioFixed)} + ${formatClp(doc.pricing.aperitivoBarraPerPax)}/PAX`,
            },
          ].map((opt) => {
            const active = doc.menu.drinks.mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDrinksMode(opt.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-brand-gold bg-brand-cream/80 ring-2 ring-brand-gold/40"
                    : "border-brand-charcoal/15 bg-white hover:bg-brand-cream/30"
                }`}
              >
                <span className="block text-sm font-bold text-brand-charcoal">
                  {opt.title}
                </span>
                <span className="cotizador-tabular mt-0.5 block text-xs text-brand-charcoal/70">
                  {opt.sub}
                </span>
              </button>
            );
          })}
        </div>

        {doc.menu.drinks.mode === "barra_completa" && (
          <div>
            <p className="mb-2 text-xs font-semibold text-brand-charcoal/75">
              Destilados / tragos a incluir
            </p>
            <div className="flex flex-wrap gap-2">
              {allSpirits.map((spirit) => {
                const selected = doc.menu.drinks.selectedSpirits.includes(spirit);
                return (
                  <button
                    key={spirit}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        menu: {
                          ...prev.menu,
                          drinks: {
                            ...prev.menu.drinks,
                            selectedSpirits: toggleString(
                              prev.menu.drinks.selectedSpirits,
                              spirit
                            ),
                          },
                        },
                      }))
                    }
                    className={`min-h-10 rounded-full border px-4 text-xs font-bold transition ${
                      selected
                        ? "border-brand-charcoal bg-brand-charcoal text-brand-gold"
                        : "border-brand-charcoal/15 bg-brand-cream/25 text-brand-charcoal"
                    }`}
                  >
                    {spirit}
                  </button>
                );
              })}
            </div>
            <CustomChipAdder
              placeholder="Agregar trago o destilado propio (ej: Aperol Spritz)..."
              onAdd={(val) =>
                onChange((prev) => ({
                  ...prev,
                  menu: {
                    ...prev.menu,
                    drinks: {
                      ...prev.menu.drinks,
                      selectedSpirits: Array.from(
                        new Set([...prev.menu.drinks.selectedSpirits, val])
                      ),
                    },
                  },
                }))
              }
            />
          </div>
        )}

        <div className="flex items-start justify-between gap-3 border-t border-brand-charcoal/10 pt-3">
          <div>
            <p className="text-sm font-bold text-brand-charcoal">
              Barra de Mocktails (Sin Alcohol)
            </p>
            <p className="text-xs text-brand-charcoal/65">
              {MOCKTAILS_DESCRIPTION} (+{formatClp(doc.pricing.mocktailsPerPax)}/PAX)
            </p>
          </div>
          <ToggleSwitch
            checked={doc.menu.drinks.mocktails}
            label="Activar barra de mocktails"
            onToggle={() =>
              onChange((prev) => ({
                ...prev,
                menu: {
                  ...prev.menu,
                  drinks: {
                    ...prev.menu.drinks,
                    mocktails: !prev.menu.drinks.mocktails,
                  },
                },
              }))
            }
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="ctz-drinks-notes"
            className="text-xs font-semibold text-brand-charcoal/75"
          >
            Notas de barra / bebestibles (aparece en el PDF)
          </label>
          <textarea
            id="ctz-drinks-notes"
            rows={2}
            value={doc.menu.drinks.notes}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                menu: {
                  ...prev.menu,
                  drinks: { ...prev.menu.drinks, notes: e.target.value },
                },
              }))
            }
            placeholder="Ej: Vino reserva 1 botella c/3 personas, espumante brindis, hielo incluido..."
            className="w-full rounded-xl border border-brand-charcoal/20 px-3 py-2 text-xs"
          />
        </div>
      </section>

      {/* Trasnoche / Bajón */}
      <section className="space-y-3 rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="ctz-heading font-bold text-brand-charcoal">
              Trasnoche / Bajón
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              +{formatClp(doc.pricing.trasnochePerPax)}/PAX
            </p>
          </div>
          <ToggleSwitch
            checked={doc.menu.trasnoche.enabled}
            label="Activar trasnoche o bajón"
            onToggle={() =>
              onChange((prev) => ({
                ...prev,
                menu: {
                  ...prev.menu,
                  trasnoche: {
                    ...prev.menu.trasnoche,
                    enabled: !prev.menu.trasnoche.enabled,
                  },
                },
              }))
            }
          />
        </div>
        {doc.menu.trasnoche.enabled && (
          <div>
            <div className="flex flex-wrap gap-2">
              {allTrasnoche.map((item) => {
                const selected = doc.menu.trasnoche.items.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        menu: {
                          ...prev.menu,
                          trasnoche: {
                            ...prev.menu.trasnoche,
                            items: toggleString(prev.menu.trasnoche.items, item),
                          },
                        },
                      }))
                    }
                    className={`min-h-9 rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                      selected
                        ? "border-brand-gold bg-brand-gold/25 font-semibold text-brand-charcoal"
                        : "border-brand-charcoal/12 bg-white text-brand-charcoal/70"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
            <CustomChipAdder
              placeholder="Agregar opción de trasnoche propia..."
              onAdd={(val) =>
                onChange((prev) => ({
                  ...prev,
                  menu: {
                    ...prev.menu,
                    trasnoche: {
                      ...prev.menu.trasnoche,
                      items: Array.from(new Set([...prev.menu.trasnoche.items, val])),
                    },
                  },
                }))
              }
            />
          </div>
        )}
      </section>

      {/* Menaje y Mobiliario Comedor */}
      <section className="space-y-4 rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm sm:p-5">
        <div>
          <h2 className="ctz-heading font-bold text-brand-charcoal">
            Menaje y Mobiliario de Comedor
          </h2>
          <p className="mt-0.5 text-xs text-brand-charcoal/65">
            {formatDef.includesTablewareInBase
              ? "El formato Buffet del Asador ya incluye vajillería base sin cobro extra."
              : "Elige entre desechables ecológicos o upgrade a vajillería y cristalería completa."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={formatDef.includesTablewareInBase}
            onClick={() => setTableware("desechables")}
            className={`min-h-12 rounded-xl border px-3 text-xs font-bold transition disabled:opacity-45 ${
              !formatDef.includesTablewareInBase && doc.menu.tableware === "desechables"
                ? "border-brand-charcoal bg-brand-charcoal text-brand-cream"
                : "border-brand-charcoal/15 bg-brand-cream/25 text-brand-charcoal"
            }`}
          >
            Desechables eco
            <span className="mt-0.5 block font-normal opacity-75">Incluido</span>
          </button>
          <button
            type="button"
            onClick={() => setTableware("vajilla_completa")}
            className={`min-h-12 rounded-xl border px-3 text-xs font-bold transition ${
              formatDef.includesTablewareInBase || doc.menu.tableware === "vajilla_completa"
                ? "border-brand-gold bg-brand-gold/30 text-brand-charcoal ring-2 ring-brand-gold/40"
                : "border-brand-charcoal/15 bg-brand-cream/25 text-brand-charcoal"
            }`}
          >
            Vajilla completa
            <span className="cotizador-tabular mt-0.5 block font-normal opacity-80">
              {formatDef.includesTablewareInBase
                ? "Incluida en Buffet"
                : `+${formatClp(doc.pricing.vajillaCompletaPerPax)}/PAX`}
            </span>
          </button>
        </div>

        <div className="flex items-start justify-between gap-3 border-t border-brand-charcoal/10 pt-3">
          <div>
            <p className="text-sm font-bold text-brand-charcoal">
              Mobiliario de Comedor
            </p>
            <p className="text-xs text-brand-charcoal/65">
              Mesones rústicos o redondos c/ mantel, sillas Crossback o Chiavari y guirnaldas LED (+{formatClp(doc.pricing.mobiliarioComedorPerPax)}/PAX).
            </p>
          </div>
          <ToggleSwitch
            checked={doc.menu.diningFurniture}
            label="Activar mobiliario de comedor"
            onToggle={() =>
              onChange((prev) => ({
                ...prev,
                menu: { ...prev.menu, diningFurniture: !prev.menu.diningFurniture },
              }))
            }
          />
        </div>
      </section>
    </div>
  );
}
