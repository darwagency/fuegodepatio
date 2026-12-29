"use client";

import React from "react";
import { createBlankQuote, QUOTE_PRESETS } from "@/lib/cotizador/catalog";
import type { QuoteDocumentV1 } from "@/lib/cotizador/types";
import { IconSparkles, IconX } from "./Icons";

interface PresetsModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (doc: QuoteDocumentV1, label: string) => void;
}

export default function PresetsModal({
  open,
  onClose,
  onSelect,
}: PresetsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cargar plantilla de referencia"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88svh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-brand-charcoal/10 bg-brand-charcoal px-5 py-4 text-brand-cream">
          <div className="flex items-center gap-2">
            <IconSparkles className="size-5 text-brand-gold" />
            <div>
              <h2 className="ctz-display text-lg font-bold">Plantillas de Referencia</h2>
              <p className="text-[11px] text-brand-cream/70">
                Casos reales calibrados de Fuego de Patio (2026–2027)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar plantillas"
            className="flex size-9 items-center justify-center rounded-full bg-white/10 text-brand-cream hover:bg-white/20"
          >
            <IconX />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4 sm:p-5">
          {QUOTE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                onSelect(preset.build(), preset.name);
                onClose();
              }}
              className="flex w-full flex-col rounded-2xl border border-brand-charcoal/12 bg-brand-cream/25 p-4 text-left transition hover:border-brand-gold hover:bg-brand-cream/70 active:scale-[0.99]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-brand-charcoal">
                  {preset.name}
                </span>
                <span className="rounded-full bg-brand-charcoal px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-gold">
                  {preset.tag}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-brand-charcoal/75">
                {preset.description}
              </p>
              <p className="cotizador-tabular mt-2 text-xs font-extrabold text-brand-charcoal">
                {preset.referenceLabel}
              </p>
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              onSelect(createBlankQuote(), "Cotización en blanco");
              onClose();
            }}
            className="flex w-full items-center justify-center rounded-2xl border-2 border-dashed border-brand-charcoal/25 bg-white p-4 text-sm font-bold text-brand-charcoal transition hover:border-brand-gold hover:bg-brand-cream/30"
          >
            + Empezar cotización en blanco
          </button>
        </div>
      </div>
    </div>
  );
}
