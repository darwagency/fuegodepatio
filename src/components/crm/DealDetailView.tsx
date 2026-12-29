"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { calculateQuote } from "@/lib/cotizador/calculator";
import { exportQuoteToPdf } from "@/lib/cotizador/pdf";
import {
  ACTIVITY_TYPES,
  DEAL_STAGES,
  FORMAT_LABEL_MAP,
  PAYMENT_METHOD_MAP,
  buildDirectWhatsAppUrl,
  formatClp,
  formatRelativeDateTimeEs,
  formatShortDateEs,
  getDealEventTypeLabel,
  type ActivityType,
  type DealStage,
} from "@/lib/crm/constants";
import {
  ActivityBadge,
  DemoBadge,
  PaymentStatusBadge,
  PriorityBadge,
  QuoteStatusBadge,
  StageBadge,
} from "./CrmBadges";
import {
  IconArrowLeft,
  IconCalculator,
  IconCheckCircle,
  IconClock,
  IconDownload,
  IconEdit,
  IconFlame,
  IconMail,
  IconMapPin,
  IconPhone,
  IconPlus,
  IconRefresh,
  IconTrash,
  IconWhatsApp,
} from "./CrmIcons";
import DealFormModal from "./DealFormModal";
import PaymentFormModal from "./PaymentFormModal";
import type {
  CrmActivityRow,
  CrmClientRow,
  CrmDealRow,
  CrmPaymentRow,
  CrmQuoteRow,
} from "./types";

interface DealDetailPayload {
  deal: CrmDealRow;
  client: CrmClientRow | null;
  quotes: CrmQuoteRow[];
  payments: CrmPaymentRow[];
  activities: CrmActivityRow[];
}

export default function DealDetailView({
  dealId,
  initialData,
}: {
  dealId: number;
  initialData?: DealDetailPayload | null;
}) {
  const router = useRouter();
  const [data, setData] = useState<DealDetailPayload | null>(
    initialData ?? null
  );
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<string>("");

  const [editOpen, setEditOpen] = useState(false);
  const [paymentModal, setPaymentModal] = useState<{
    open: boolean;
    initial?: CrmPaymentRow | null;
    markPaid?: boolean;
  }>({ open: false });

  // New activity form
  const [actType, setActType] = useState<ActivityType>("nota");
  const [actTitle, setActTitle] = useState("");
  const [actBody, setActBody] = useState("");
  const [actDue, setActDue] = useState("");
  const [submittingAct, setSubmittingAct] = useState(false);
  const [syncingQuoteId, setSyncingQuoteId] = useState<number | null>(null);
  const [downloadingQuoteId, setDownloadingQuoteId] = useState<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3200);
  };

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/crm/deals/${dealId}`, { cache: "no-store" });
      if (!res.ok) {
        setError(res.status === 404 ? "Evento no encontrado." : "Error al cargar el evento.");
        return;
      }
      const json = (await res.json()) as DealDetailPayload;
      setData(json);
    } catch {
      setError("Error de red al cargar el detalle.");
    } finally {
      setLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    if (initialData) return;
    const t = window.setTimeout(() => void loadDetail(), 0);
    return () => window.clearTimeout(t);
  }, [initialData, loadDetail]);

  const handleStageClick = async (stage: DealStage) => {
    if (!data || data.deal.stage === stage) return;
    const res = await fetch(`/api/crm/deals/${dealId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage }),
    });
    if (res.ok) {
      showToast("Etapa actualizada");
      await loadDetail();
    }
  };

  const handleDeleteDeal = async () => {
    if (!window.confirm("¿Eliminar este evento y todos sus pagos y actividades?")) {
      return;
    }
    const res = await fetch(`/api/crm/deals/${dealId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/crm/pipeline");
    }
  };

  const handleDownloadQuotePdf = async (quoteId: number) => {
    setDownloadingQuoteId(quoteId);
    try {
      const res = await fetch(`/api/crm/quotes/${quoteId}`);
      if (!res.ok) return;
      const json = await res.json();
      const doc = json.quote?.documentJson;
      if (!doc) return;
      const breakdown = calculateQuote(doc);
      const filename = await exportQuoteToPdf(doc, breakdown);
      showToast(`PDF descargado: ${filename}`);
    } finally {
      setDownloadingQuoteId(null);
    }
  };

  const handleSyncPayments = async (quoteId: number) => {
    setSyncingQuoteId(quoteId);
    try {
      const res = await fetch(`/api/crm/quotes/${quoteId}/sync-payments`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "No se pudieron sincronizar cuotas.");
        return;
      }
      showToast(`Cuotas sincronizadas (${json.createdCount} creada/s)`);
      await loadDetail();
    } finally {
      setSyncingQuoteId(null);
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actTitle.trim()) return;
    setSubmittingAct(true);
    try {
      const res = await fetch("/api/crm/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId,
          type: actType,
          title: actTitle.trim(),
          body: actBody.trim(),
          dueAt: actDue ? new Date(`${actDue}T12:00:00Z`).toISOString() : null,
        }),
      });
      if (res.ok) {
        setActTitle("");
        setActBody("");
        setActDue("");
        showToast("Registro agregado a la bitácora");
        await loadDetail();
      }
    } finally {
      setSubmittingAct(false);
    }
  };

  const handleToggleTask = async (act: CrmActivityRow) => {
    const res = await fetch(`/api/crm/activities/${act.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: !act.completedAt }),
    });
    if (res.ok) await loadDetail();
  };

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-7xl space-y-5 animate-pulse">
        <div className="h-10 w-72 rounded-xl bg-brand-charcoal/10" />
        <div className="h-24 rounded-2xl bg-white/80" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-80 rounded-2xl bg-white/80 lg:col-span-2" />
          <div className="h-80 rounded-2xl bg-white/80" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-900">
        <p className="font-bold">{error || "Evento no encontrado"}</p>
        <Link
          href="/crm/pipeline"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-charcoal px-4 py-2 text-xs font-bold text-brand-cream"
        >
          <IconArrowLeft className="size-3.5" />
          Volver al Pipeline
        </Link>
      </div>
    );
  }

  const { deal, client, quotes, payments, activities } = data;
  const totalScheduled = payments
    .filter((p) => p.status !== "anulado")
    .reduce((acc, p) => acc + p.amountClp, 0);
  const totalPaid = payments
    .filter((p) => p.status === "pagado")
    .reduce((acc, p) => acc + p.amountClp, 0);
  const targetBudget = totalScheduled > 0 ? totalScheduled : deal.estimatedValueClp;
  const paidPct =
    targetBudget > 0 ? Math.min(100, Math.round((totalPaid / targetBudget) * 100)) : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/crm/pipeline"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-charcoal/65 hover:text-brand-charcoal"
          >
            <IconArrowLeft className="size-3.5" />
            <span>Pipeline</span>
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <h1 className="crm-display text-2xl font-bold text-brand-charcoal sm:text-3xl">
              {deal.title}
            </h1>
            <StageBadge stage={deal.stage} />
            <PriorityBadge priority={deal.priority} />
            {deal.isDemo && <DemoBadge />}
          </div>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            {getDealEventTypeLabel(deal.eventType, deal.eventTypeCustom)} ·{" "}
            <strong className="crm-tabular">{deal.pax} PAX</strong> ·{" "}
            {formatShortDateEs(deal.eventDate)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/crm/cotizador?dealId=${deal.id}`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-gold px-4 text-xs font-bold text-brand-charcoal shadow-sm transition hover:brightness-95"
          >
            <IconCalculator className="size-4" />
            <span>Nueva Cotización</span>
          </Link>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-brand-charcoal/20 bg-white px-3.5 text-xs font-bold text-brand-charcoal hover:bg-brand-cream"
          >
            <IconEdit className="size-3.5" />
            <span>Editar</span>
          </button>
          <button
            type="button"
            onClick={handleDeleteDeal}
            aria-label="Eliminar evento"
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-red-200 bg-white px-3 text-xs font-bold text-red-700 hover:bg-red-50"
          >
            <IconTrash className="size-4" />
          </button>
        </div>
      </div>

      {/* Stage Progress Bar */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-brand-charcoal/10 bg-white p-2.5 shadow-sm">
        {DEAL_STAGES.map((stage) => {
          const active = deal.stage === stage.id;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => void handleStageClick(stage.id)}
              className={`min-h-9 shrink-0 rounded-xl px-3 text-xs font-bold transition ${
                active
                  ? "bg-brand-charcoal text-brand-gold shadow-xs"
                  : "bg-brand-cream/35 text-brand-charcoal/70 hover:bg-brand-cream hover:text-brand-charcoal"
              }`}
            >
              {stage.label}
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {/* Left Column */}
        <div className="space-y-6">
          {/* Event Specs Card */}
          <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="crm-heading font-bold text-brand-charcoal">
                Ficha del Evento
              </h2>
              <span className="crm-tabular text-base font-extrabold text-brand-charcoal">
                {formatClp(deal.estimatedValueClp)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl bg-brand-cream/35 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoal/55">
                  Fecha
                </span>
                <span className="mt-0.5 block font-bold text-brand-charcoal">
                  {formatShortDateEs(deal.eventDate)}
                </span>
              </div>
              <div className="rounded-xl bg-brand-cream/35 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoal/55">
                  Horario
                </span>
                <span className="mt-0.5 block font-bold text-brand-charcoal">
                  {deal.timeRange || "Por confirmar"}
                </span>
              </div>
              <div className="rounded-xl bg-brand-cream/35 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoal/55">
                  Invitados
                </span>
                <span className="crm-tabular mt-0.5 block font-bold text-brand-charcoal">
                  {deal.pax} PAX
                </span>
              </div>
              <div className="rounded-xl bg-brand-cream/35 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoal/55">
                  Comuna
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 font-bold text-brand-charcoal">
                  <IconMapPin className="size-3 text-brand-gold" />
                  {deal.comuna || "Por definir"}
                </span>
              </div>
              <div className="rounded-xl bg-brand-cream/35 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoal/55">
                  Recinto / Venue
                </span>
                <span className="mt-0.5 block font-bold text-brand-charcoal">
                  {deal.venueName || "Recinto propio"}
                </span>
              </div>
              <div className="rounded-xl bg-brand-cream/35 p-3">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoal/55">
                  Espacio
                </span>
                <span className="mt-0.5 block font-bold text-brand-charcoal">
                  {deal.workSpace || "Por definir"}
                </span>
              </div>
            </div>

            {(deal.interestedGastronomy.length > 0 ||
              deal.interestedExtras.length > 0) && (
              <div className="mt-4 space-y-2 border-t border-brand-charcoal/8 pt-3">
                {deal.interestedGastronomy.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-brand-charcoal/60 mr-1">
                      Gastronomía:
                    </span>
                    {deal.interestedGastronomy.map((g) => (
                      <span
                        key={g}
                        className="rounded-full bg-brand-gold/25 px-2.5 py-0.5 text-[11px] font-bold text-brand-charcoal"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                )}
                {deal.interestedExtras.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-brand-charcoal/60 mr-1">
                      Adicionales:
                    </span>
                    {deal.interestedExtras.map((e) => (
                      <span
                        key={e}
                        className="rounded-full bg-brand-charcoal/8 px-2.5 py-0.5 text-[11px] font-semibold text-brand-charcoal"
                      >
                        {e}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {deal.notes && (
              <p className="mt-4 rounded-xl border border-brand-charcoal/10 bg-brand-cream/25 px-3.5 py-2.5 text-xs leading-relaxed text-brand-charcoal/85">
                {deal.notes}
              </p>
            )}
          </section>

          {/* Quotes Section */}
          <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="crm-heading font-bold text-brand-charcoal">
                  Cotizaciones ({quotes.length})
                </h2>
                <p className="text-xs text-brand-charcoal/60">
                  Propuestas vinculadas y guardadas en Neon Postgres
                </p>
              </div>
              <Link
                href={`/crm/cotizador?dealId=${deal.id}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-brand-gold/25 px-3 text-xs font-bold text-brand-charcoal hover:bg-brand-gold/45"
              >
                <IconPlus className="size-3.5" />
                <span>Nueva cotización</span>
              </Link>
            </div>

            {quotes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-brand-charcoal/15 p-6 text-center">
                <p className="text-xs text-brand-charcoal/65">
                  Aún no hay cotizaciones guardadas para este evento.
                </p>
                <Link
                  href={`/crm/cotizador?dealId=${deal.id}`}
                  className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-brand-gold px-4 text-xs font-bold text-brand-charcoal"
                >
                  <IconCalculator className="size-4" />
                  <span>Armar cotización ahora</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {quotes.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-brand-charcoal/10 bg-brand-cream/20 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-brand-charcoal">
                            {q.quoteNumber}
                          </span>
                          <span className="rounded bg-brand-charcoal/8 px-1.5 py-0.5 text-[10px] font-bold text-brand-charcoal/70">
                            v{q.version}
                          </span>
                          <QuoteStatusBadge status={q.status} />
                        </div>
                        <p className="mt-1 text-xs text-brand-charcoal/70">
                          {FORMAT_LABEL_MAP.get(q.format) || q.format} ·{" "}
                          {q.pax} PAX {q.includeIva ? "(c/ IVA)" : "(Neto)"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="crm-tabular text-base font-extrabold text-brand-charcoal">
                          {formatClp(q.totalClp)}
                        </p>
                        <p className="crm-tabular text-[11px] text-brand-charcoal/60">
                          {formatClp(q.pricePerPaxClp)} / PAX
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-brand-charcoal/75">
                      {q.meatTotalKg > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-semibold ring-1 ring-brand-charcoal/10">
                          <IconFlame className="size-3 text-brand-gold" />
                          {q.meatTotalKg} kg carne
                        </span>
                      )}
                      {q.totalBocados > 0 && (
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold ring-1 ring-brand-charcoal/10">
                          {q.totalBocados} bocados
                        </span>
                      )}
                      {q.totalStaff > 0 && (
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold ring-1 ring-brand-charcoal/10">
                          {q.totalStaff} pers. equipo
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-brand-charcoal/8 pt-3">
                      <Link
                        href={`/crm/cotizador?quoteId=${q.id}`}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-brand-charcoal px-3 text-[11px] font-bold text-brand-cream hover:bg-brand-charcoal/90"
                      >
                        <IconCalculator className="size-3.5 text-brand-gold" />
                        <span>Abrir en Cotizador</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDownloadQuotePdf(q.id)}
                        disabled={downloadingQuoteId === q.id}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-brand-charcoal/15 bg-white px-3 text-[11px] font-bold text-brand-charcoal hover:bg-brand-cream disabled:opacity-60"
                      >
                        <IconDownload className="size-3.5" />
                        <span>
                          {downloadingQuoteId === q.id ? "Generando..." : "PDF"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSyncPayments(q.id)}
                        disabled={syncingQuoteId === q.id}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-brand-gold/60 bg-brand-gold/15 px-3 text-[11px] font-bold text-brand-charcoal hover:bg-brand-gold/30 disabled:opacity-60"
                      >
                        <IconRefresh className="size-3.5" />
                        <span>
                          {syncingQuoteId === q.id
                            ? "Sincronizando..."
                            : "Sincronizar cuotas"}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Payments Section */}
          <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="crm-heading font-bold text-brand-charcoal">
                  Plan de Pagos y Abonos
                </h2>
                <p className="text-xs text-brand-charcoal/60">
                  Recaudado:{" "}
                  <strong className="crm-tabular text-emerald-800">
                    {formatClp(totalPaid)}
                  </strong>{" "}
                  de{" "}
                  <strong className="crm-tabular text-brand-charcoal">
                    {formatClp(targetBudget)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModal({ open: true })}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-brand-gold/25 px-3 text-xs font-bold text-brand-charcoal hover:bg-brand-gold/45"
              >
                <IconPlus className="size-3.5" />
                <span>Agregar cuota</span>
              </button>
            </div>

            <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-brand-charcoal/10">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${paidPct}%` }}
              />
            </div>

            {payments.length === 0 ? (
              <p className="rounded-xl border border-dashed border-brand-charcoal/15 p-5 text-center text-xs text-brand-charcoal/60">
                Sin cuotas registradas. Puedes agregar una manualmente o sincronizarlas desde una cotización.
              </p>
            ) : (
              <div className="divide-y divide-brand-charcoal/8">
                {payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-brand-charcoal">
                          {p.label}
                        </span>
                        <PaymentStatusBadge status={p.status} />
                      </div>
                      <p className="mt-0.5 text-[11px] text-brand-charcoal/65">
                        Vence: {formatShortDateEs(p.dueDate)}
                        {p.status === "pagado" &&
                          ` · Pagado vía ${PAYMENT_METHOD_MAP.get(p.paymentMethod) || p.paymentMethod}${p.reference ? ` (${p.reference})` : ""}`}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="crm-tabular text-sm font-extrabold text-brand-charcoal">
                        {formatClp(p.amountClp)}
                      </span>
                      {p.status !== "pagado" && (
                        <button
                          type="button"
                          onClick={() =>
                            setPaymentModal({
                              open: true,
                              initial: p,
                              markPaid: true,
                            })
                          }
                          className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                        >
                          Registrar pago
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setPaymentModal({ open: true, initial: p })
                        }
                        aria-label={`Editar ${p.label}`}
                        className="rounded-lg border border-brand-charcoal/15 p-1.5 text-brand-charcoal/70 hover:bg-brand-cream"
                      >
                        <IconEdit className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Client Contact Card */}
          {client && (
            <section className="rounded-2xl border border-brand-charcoal/10 bg-brand-charcoal p-5 text-brand-cream shadow-md">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-gold">
                Cliente
              </p>
              <Link
                href={`/crm/clientes/${client.id}`}
                className="crm-display mt-1 block text-xl font-bold text-white hover:text-brand-gold"
              >
                {client.name}
              </Link>
              {client.company && (
                <p className="text-xs text-brand-cream/70">{client.company}</p>
              )}

              <div className="mt-4 space-y-2 text-xs text-brand-cream/85">
                {client.phone && <p>📱 {client.phone}</p>}
                {client.email && <p>✉️ {client.email}</p>}
                {client.comuna && <p>📍 {client.comuna}</p>}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {client.phone && (
                  <a
                    href={buildDirectWhatsAppUrl(
                      client.phone,
                      `¡Hola ${client.name}! Te escribimos de Fuego de Patio sobre "${deal.title}".`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-2 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    <IconWhatsApp className="size-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}
                {client.phone && (
                  <a
                    href={`tel:${client.phone}`}
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-brand-cream/20 bg-white/10 px-2 text-xs font-bold text-brand-cream hover:bg-white/15"
                  >
                    <IconPhone className="size-3.5" />
                    <span>Llamar</span>
                  </a>
                )}
                {client.email && (
                  <a
                    href={`mailto:${client.email}`}
                    className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-brand-cream/20 bg-white/10 px-2 text-xs font-bold text-brand-cream hover:bg-white/15"
                  >
                    <IconMail className="size-3.5" />
                    <span>Correo</span>
                  </a>
                )}
              </div>

              <Link
                href={`/crm/clientes/${client.id}`}
                className="mt-3 block text-center text-[11px] font-bold text-brand-gold underline underline-offset-4"
              >
                Ver ficha completa del cliente →
              </Link>
            </section>
          )}

          {/* Activities & Tasks */}
          <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
            <h2 className="crm-heading mb-3 font-bold text-brand-charcoal">
              Bitácora y Tareas
            </h2>

            <form
              onSubmit={handleAddActivity}
              className="space-y-2.5 rounded-xl border border-brand-charcoal/10 bg-brand-cream/25 p-3"
            >
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={actType}
                  onChange={(e) => setActType(e.target.value as ActivityType)}
                  className="min-h-9 rounded-lg border border-brand-charcoal/15 bg-white px-2.5 text-xs font-semibold"
                >
                  {ACTIVITY_TYPES.filter((a) => a.id !== "sistema").map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={actDue}
                  onChange={(e) => setActDue(e.target.value)}
                  aria-label="Fecha límite de seguimiento"
                  className="min-h-9 rounded-lg border border-brand-charcoal/15 bg-white px-2.5 text-xs"
                />
              </div>
              <input
                type="text"
                value={actTitle}
                onChange={(e) => setActTitle(e.target.value)}
                placeholder="Ej: Llamar para confirmar menú infantil..."
                required
                className="min-h-9 w-full rounded-lg border border-brand-charcoal/15 bg-white px-3 text-xs"
              />
              <textarea
                rows={2}
                value={actBody}
                onChange={(e) => setActBody(e.target.value)}
                placeholder="Detalles opcionales..."
                className="w-full rounded-lg border border-brand-charcoal/15 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={submittingAct}
                className="min-h-9 w-full rounded-lg bg-brand-charcoal text-xs font-bold text-brand-cream hover:bg-brand-charcoal/90 disabled:opacity-60"
              >
                {submittingAct ? "Guardando..." : "Registrar en bitácora"}
              </button>
            </form>

            <div className="mt-4 space-y-3">
              {activities.length === 0 ? (
                <p className="py-4 text-center text-xs text-brand-charcoal/55">
                  Sin registros aún.
                </p>
              ) : (
                activities.map((a) => (
                  <div
                    key={a.id}
                    className={`rounded-xl border border-brand-charcoal/10 p-3 text-xs ${
                      a.completedAt ? "bg-stone-50/70 opacity-75" : "bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ActivityBadge type={a.type} />
                        {a.dueAt && !a.completedAt && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-800">
                            <IconClock className="size-3" />
                            {formatShortDateEs(a.dueAt)}
                          </span>
                        )}
                      </div>
                      {(a.type === "tarea" || a.dueAt) && (
                        <button
                          type="button"
                          onClick={() => void handleToggleTask(a)}
                          className={`shrink-0 ${
                            a.completedAt
                              ? "text-emerald-600"
                              : "text-brand-charcoal/35 hover:text-emerald-600"
                          }`}
                          title={
                            a.completedAt ? "Reabrir tarea" : "Marcar completada"
                          }
                        >
                          <IconCheckCircle className="size-4.5" />
                        </button>
                      )}
                    </div>
                    <p
                      className={`mt-1.5 font-bold text-brand-charcoal ${
                        a.completedAt ? "line-through" : ""
                      }`}
                    >
                      {a.title}
                    </p>
                    {a.body && (
                      <p className="mt-1 whitespace-pre-line text-brand-charcoal/75">
                        {a.body}
                      </p>
                    )}
                    <p className="mt-1.5 text-[10px] text-brand-charcoal/50">
                      {formatRelativeDateTimeEs(a.createdAt)}
                      {a.createdByName ? ` · ${a.createdByName}` : ""}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {editOpen && (
        <DealFormModal
          open={editOpen}
          initial={deal}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            showToast("Evento actualizado");
            void loadDetail();
          }}
        />
      )}

      {paymentModal.open && (
        <PaymentFormModal
          open={paymentModal.open}
          dealId={deal.id}
          initial={paymentModal.initial}
          defaultMarkPaid={paymentModal.markPaid}
          onClose={() => setPaymentModal({ open: false })}
          onSaved={() => {
            showToast("Pago guardado");
            void loadDetail();
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-brand-charcoal px-4 py-2.5 text-xs font-bold text-brand-gold shadow-xl ring-1 ring-brand-gold/40 lg:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
