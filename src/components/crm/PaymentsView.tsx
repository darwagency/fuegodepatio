"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  PAYMENT_METHOD_MAP,
  formatClp,
  formatShortDateEs,
} from "@/lib/crm/constants";
import { DemoBadge, PaymentStatusBadge } from "./CrmBadges";
import { IconEdit, IconPlus } from "./CrmIcons";
import PaymentFormModal from "./PaymentFormModal";
import type { CrmPaymentRow } from "./types";

interface PaymentsInitialData {
  payments: CrmPaymentRow[];
  summary: {
    collectedClp: number;
    pendingClp: number;
    overdueClp: number;
  };
}

export default function PaymentsView({
  initialData,
}: {
  initialData?: PaymentsInitialData;
}) {
  const [payments, setPayments] = useState<CrmPaymentRow[]>(
    initialData?.payments ?? []
  );
  const [summary, setSummary] = useState(
    initialData?.summary ?? {
      collectedClp: 0,
      pendingClp: 0,
      overdueClp: 0,
    }
  );
  const [statusFilter, setStatusFilter] = useState("todos");
  const [loading, setLoading] = useState(!initialData);
  const [modal, setModal] = useState<{
    open: boolean;
    initial?: CrmPaymentRow | null;
    markPaid?: boolean;
  }>({ open: false });

  const loadedStatusRef = useRef<string | null>(initialData ? "todos" : null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const payRes = await fetch(`/api/crm/payments?status=${statusFilter}`, {
        cache: "no-store",
      });
      if (payRes.ok) {
        const j = await payRes.json();
        setPayments(j.payments || []);
        setSummary(
          j.summary || { collectedClp: 0, pendingClp: 0, overdueClp: 0 }
        );
        loadedStatusRef.current = statusFilter;
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    if (loadedStatusRef.current === statusFilter) return;
    const t = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(t);
  }, [loadData, statusFilter]);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-ochre">
            Control Financiero
          </p>
          <h1 className="crm-display mt-1 text-2xl font-bold text-brand-charcoal sm:text-3xl">
            Pagos y Abonos
          </h1>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            Seguimiento de cuotas 30/30/40, transferencias y saldos por cobrar.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModal({ open: true })}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-gold px-4 text-xs font-bold text-brand-charcoal shadow-sm"
        >
          <IconPlus className="size-4" />
          <span>Nuevo Abono / Cuota</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Total Recaudado
          </p>
          <p className="crm-tabular mt-1.5 text-2xl font-extrabold text-emerald-900">
            {formatClp(summary.collectedClp)}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-charcoal/65">
            Pendiente por Cobrar
          </p>
          <p className="crm-tabular mt-1.5 text-2xl font-extrabold text-brand-charcoal">
            {formatClp(summary.pendingClp)}
          </p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/60 p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-red-800">
            Vencido
          </p>
          <p className="crm-tabular mt-1.5 text-2xl font-extrabold text-red-900">
            {formatClp(summary.overdueClp)}
          </p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "todos", label: "Todos" },
          { id: "pendiente", label: "Pendientes" },
          { id: "vencido", label: "Vencidos" },
          { id: "pagado", label: "Pagados" },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id)}
            className={`min-h-9 rounded-full px-4 text-xs font-bold transition ${
              statusFilter === f.id
                ? "bg-brand-charcoal text-brand-gold"
                : "border border-brand-charcoal/15 bg-white text-brand-charcoal/80 hover:bg-brand-cream"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-brand-charcoal/10 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-brand-charcoal/10 bg-brand-cream/40 text-[11px] font-bold uppercase tracking-wider text-brand-charcoal/70">
              <tr>
                <th className="px-4 py-3">Concepto</th>
                <th className="px-4 py-3">Evento / Cliente</th>
                <th className="px-4 py-3">Vencimiento</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Monto</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-charcoal/8">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-brand-charcoal/55">
                    Cargando pagos...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-brand-charcoal/55">
                    No hay cuotas registradas con ese filtro.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-brand-cream/20">
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-bold text-brand-charcoal">{p.label}</p>
                        {p.isDemo && <DemoBadge />}
                      </div>
                      <p className="text-[11px] text-brand-charcoal/60">
                        {PAYMENT_METHOD_MAP.get(p.paymentMethod) || p.paymentMethod}
                        {p.reference ? ` · Ref: ${p.reference}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/crm/eventos/${p.dealId}`}
                        className="font-bold text-brand-charcoal hover:text-brand-ochre hover:underline"
                      >
                        {p.dealTitle}
                      </Link>
                      <p className="text-[11px] text-brand-charcoal/65">
                        {p.clientName}
                        {p.quoteNumber ? ` · ${p.quoteNumber}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-brand-charcoal/80 whitespace-nowrap">
                      {formatShortDateEs(p.dueDate)}
                    </td>
                    <td className="px-4 py-3">
                      <PaymentStatusBadge status={p.status} />
                    </td>
                    <td className="crm-tabular px-4 py-3 text-right font-extrabold text-brand-charcoal whitespace-nowrap">
                      {formatClp(p.amountClp)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {p.status !== "pagado" && (
                          <button
                            type="button"
                            onClick={() =>
                              setModal({ open: true, initial: p, markPaid: true })
                            }
                            className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            Registrar pago
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setModal({ open: true, initial: p })}
                          aria-label={`Editar ${p.label}`}
                          className="rounded-lg border border-brand-charcoal/15 p-1.5 text-brand-charcoal/70 hover:bg-brand-cream"
                        >
                          <IconEdit className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modal.open && (
        <PaymentFormModal
          open={modal.open}
          initial={modal.initial}
          defaultMarkPaid={modal.markPaid}
          onClose={() => setModal({ open: false })}
          onSaved={() => void loadData()}
        />
      )}
    </div>
  );
}
