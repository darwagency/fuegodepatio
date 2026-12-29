"use client";

import React, { useEffect, useState } from "react";
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  type PaymentMethod,
  type PaymentStatus,
} from "@/lib/crm/constants";
import { ModalShell } from "./CrmBadges";
import type { CrmPaymentRow } from "./types";

interface PaymentFormModalProps {
  open: boolean;
  dealId?: number;
  dealOptions?: Array<{ id: number; title: string; clientName: string }>;
  initial?: Partial<CrmPaymentRow> | null;
  defaultMarkPaid?: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export default function PaymentFormModal({
  open,
  dealId,
  dealOptions = [],
  initial,
  defaultMarkPaid = false,
  onClose,
  onSaved,
}: PaymentFormModalProps) {
  const isEdit = Boolean(initial?.id);
  const [loadedDeals, setLoadedDeals] = useState(dealOptions);
  const [loadingDeals, setLoadingDeals] = useState(false);
  const [selectedDealId, setSelectedDealId] = useState<string>(
    String(initial?.dealId ?? dealId ?? dealOptions[0]?.id ?? "")
  );

  useEffect(() => {
    if (!open || dealId || isEdit || dealOptions.length > 0) return;
    let active = true;
    const t = window.setTimeout(async () => {
      setLoadingDeals(true);
      try {
        const res = await fetch("/api/crm/deals", { cache: "no-store" });
        if (res.ok && active) {
          const json = (await res.json()) as {
            deals?: Array<{ id: number; title: string; clientName: string }>;
          };
          const list = (json.deals || []).map((d) => ({
            id: d.id,
            title: d.title,
            clientName: d.clientName,
          }));
          setLoadedDeals(list);
          if (list.length > 0) {
            setSelectedDealId((prev) => prev || String(list[0].id));
          }
        }
      } finally {
        if (active) setLoadingDeals(false);
      }
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [dealId, dealOptions.length, isEdit, open]);

  const effectiveDeals = dealOptions.length > 0 ? dealOptions : loadedDeals;
  const [label, setLabel] = useState(initial?.label ?? "");
  const [amountClp, setAmountClp] = useState(
    initial?.amountClp !== undefined ? String(initial.amountClp) : ""
  );
  const [percentage, setPercentage] = useState(
    initial?.percentage !== null && initial?.percentage !== undefined
      ? String(initial.percentage)
      : ""
  );
  const [dueDate, setDueDate] = useState(
    initial?.dueDate ? String(initial.dueDate).slice(0, 10) : ""
  );
  const [status, setStatus] = useState<PaymentStatus>(
    defaultMarkPaid ? "pagado" : initial?.status ?? "pendiente"
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initial?.paymentMethod ?? "transferencia"
  );
  const [reference, setReference] = useState(initial?.reference ?? "");
  const [paidAt, setPaidAt] = useState(
    initial?.paidAt
      ? String(initial.paidAt).slice(0, 10)
      : defaultMarkPaid
      ? new Date().toISOString().slice(0, 10)
      : ""
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.round(Number(amountClp));
    if (!label.trim()) {
      setError("Describe el concepto del abono o cuota.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Ingresa un monto válido en CLP.");
      return;
    }
    if (!isEdit && !selectedDealId) {
      setError("Selecciona el evento asociado.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const url = isEdit
        ? `/api/crm/payments/${initial!.id}`
        : "/api/crm/payments";
      const payload = {
        dealId: Number(selectedDealId),
        label: label.trim(),
        amountClp: numericAmount,
        percentage: percentage.trim() ? Number(percentage) : null,
        dueDate: dueDate || null,
        status,
        paymentMethod,
        reference: reference.trim(),
        paidAt:
          status === "pagado"
            ? paidAt
              ? new Date(`${paidAt}T12:00:00Z`).toISOString()
              : new Date().toISOString()
            : null,
        notes: notes.trim(),
      };
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo guardar el pago.");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Error de red al guardar el pago.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "min-h-11 w-full rounded-xl border border-brand-charcoal/20 bg-white px-3.5 text-sm text-brand-charcoal focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30";

  return (
    <ModalShell
      open={open}
      title={
        defaultMarkPaid
          ? "Registrar pago recibido"
          : isEdit
          ? "Editar cuota / pago"
          : "Agregar cuota / abono"
      }
      subtitle="Control financiero en pesos chilenos (CLP)"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {!dealId && !isEdit && (
            <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80 sm:col-span-2">
              Evento asociado *
              <select
                value={selectedDealId}
                onChange={(e) => setSelectedDealId(e.target.value)}
                required
                className={inputClass}
              >
                <option value="">
                  {loadingDeals ? "Cargando eventos..." : "Selecciona un evento"}
                </option>
                {effectiveDeals.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} ({d.clientName})
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80 sm:col-span-2">
            Concepto *
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ej: Cuota 1 - Abono reserva (30%)"
              required
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Monto (CLP) *
            <input
              type="number"
              min={1}
              step={1}
              value={amountClp}
              onChange={(e) => setAmountClp(e.target.value)}
              placeholder="1500000"
              required
              className={`${inputClass} crm-tabular`}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            % del total (opcional)
            <input
              type="number"
              min={0}
              max={100}
              step={0.1}
              value={percentage}
              onChange={(e) => setPercentage(e.target.value)}
              placeholder="30"
              className={`${inputClass} crm-tabular`}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Estado
            <select
              value={status}
              onChange={(e) => {
                const next = e.target.value as PaymentStatus;
                setStatus(next);
                if (next === "pagado" && !paidAt) {
                  setPaidAt(new Date().toISOString().slice(0, 10));
                }
              }}
              className={inputClass}
            >
              {PAYMENT_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Medio de pago
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className={inputClass}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Fecha vencimiento
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Fecha de pago
            <input
              type="date"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
              disabled={status !== "pagado"}
              className={`${inputClass} disabled:bg-stone-100 disabled:text-stone-400`}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80 sm:col-span-2">
            Comprobante / Referencia
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Ej: TEF-88412 / Boleta #104"
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80 sm:col-span-2">
            Notas
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-brand-charcoal/20 bg-white px-3.5 py-2 text-sm text-brand-charcoal focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
            />
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-brand-charcoal/10 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl border border-brand-charcoal/20 px-4 text-xs font-bold text-brand-charcoal hover:bg-brand-cream/50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-10 rounded-xl bg-brand-gold px-5 text-xs font-bold text-brand-charcoal transition hover:brightness-95 disabled:opacity-60"
          >
            {saving
              ? "Guardando..."
              : status === "pagado" && defaultMarkPaid
              ? "Confirmar pago"
              : "Guardar"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
