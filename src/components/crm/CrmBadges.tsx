"use client";

import React from "react";
import {
  ACTIVITY_TYPE_MAP,
  DEAL_STAGE_MAP,
  PAYMENT_STATUS_MAP,
  PRIORITY_OPTIONS,
  QUOTE_STATUS_MAP,
  type ActivityType,
  type CrmQuoteStatus,
  type DealPriority,
  type DealStage,
  type PaymentStatus,
} from "@/lib/crm/constants";

export function StageBadge({ stage }: { stage: DealStage }) {
  const def = DEAL_STAGE_MAP.get(stage);
  if (!def) return null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${def.badgeClass}`}
    >
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: def.dotColor }}
      />
      {def.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: DealPriority }) {
  const def = PRIORITY_OPTIONS.find((p) => p.id === priority);
  if (!def) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${def.badgeClass}`}
    >
      {def.label}
    </span>
  );
}

export function QuoteStatusBadge({ status }: { status: CrmQuoteStatus }) {
  const def = QUOTE_STATUS_MAP.get(status);
  if (!def) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${def.badgeClass}`}
    >
      {def.label}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const def = PAYMENT_STATUS_MAP.get(status);
  if (!def) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${def.badgeClass}`}
    >
      {def.label}
    </span>
  );
}

export function ActivityBadge({ type }: { type: ActivityType }) {
  const def = ACTIVITY_TYPE_MAP.get(type);
  if (!def) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${def.badgeClass}`}
    >
      {def.label}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span
      title="Registro de ejemplo cargado para probar la intranet. Puedes eliminarlo en 1 clic desde Resumen o Configuración."
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/60 bg-amber-100/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900 whitespace-nowrap"
    >
      <span className="size-1.5 rounded-full bg-amber-600" />
      DEMO
    </span>
  );
}

export function ModalShell({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2D2017]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`flex max-h-[92svh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-3xl border border-brand-charcoal/10 bg-white shadow-2xl sm:rounded-3xl`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-brand-charcoal/10 bg-brand-cream/40 px-5 py-4">
          <div className="min-w-0">
            <h2 className="crm-heading text-base font-bold text-brand-charcoal sm:text-lg">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-brand-charcoal/65">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-brand-charcoal/60 transition hover:bg-brand-charcoal/10 hover:text-brand-charcoal"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
