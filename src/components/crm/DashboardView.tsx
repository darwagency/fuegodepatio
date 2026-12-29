"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DEAL_STAGES,
  buildDirectWhatsAppUrl,
  formatClp,
  formatRelativeDateTimeEs,
  formatShortDateEs,
} from "@/lib/crm/constants";
import { ActivityBadge, DemoBadge, ModalShell, StageBadge } from "./CrmBadges";
import {
  IconCalculator,
  IconCheckCircle,
  IconClock,
  IconFlame,
  IconPlus,
  IconRefresh,
  IconTrash,
  IconWhatsApp,
} from "./CrmIcons";
import DealFormModal from "./DealFormModal";
import type { DashboardData } from "./types";

export default function DashboardView({
  initialData,
}: {
  initialData?: DashboardData | null;
}) {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState("");
  const [newDealOpen, setNewDealOpen] = useState(false);
  const [demoConfirmOpen, setDemoConfirmOpen] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoToast, setDemoToast] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const dashRes = await fetch("/api/crm/dashboard", { cache: "no-store" });
      if (!dashRes.ok) {
        setError("No se pudo cargar el resumen comercial.");
        return;
      }
      const dashJson = (await dashRes.json()) as DashboardData;
      setData(dashJson);
    } catch {
      setError("Error de red al cargar el dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialData) return;
    const t = window.setTimeout(() => void loadDashboard(), 0);
    return () => window.clearTimeout(t);
  }, [initialData, loadDashboard]);

  const handleCompleteTask = async (taskId: number) => {
    try {
      const res = await fetch(`/api/crm/activities/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: true }),
      });
      if (res.ok) {
        await loadDashboard();
        router.refresh();
      }
    } catch {
      // ignore transient errors
    }
  };

  const handleClearDemo = async () => {
    setDemoBusy(true);
    try {
      const res = await fetch("/api/crm/demo", { method: "DELETE" });
      if (res.ok) {
        setDemoConfirmOpen(false);
        setDemoToast("Datos de prueba eliminados. Los registros reales se mantienen intactos.");
        window.setTimeout(() => setDemoToast(""), 4500);
        await loadDashboard();
        router.refresh();
      }
    } finally {
      setDemoBusy(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-64 rounded-xl bg-brand-charcoal/10" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/80" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-white/80" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-900">
        <p className="font-bold">{error || "Sin datos disponibles"}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-3 rounded-xl bg-brand-charcoal px-4 py-2 text-xs font-bold text-brand-cream"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const maxStageCount = Math.max(
    1,
    ...data.stageCounts.map((s) => s.count)
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-ochre">
            Panel Ejecutivo
          </p>
          <h1 className="crm-display mt-1 text-2xl font-bold text-brand-charcoal sm:text-3xl">
            Resumen Comercial
          </h1>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            Estado en tiempo real de leads, eventos confirmados y caja en CLP.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-brand-charcoal/15 bg-white px-3.5 text-xs font-bold text-brand-charcoal transition hover:bg-brand-cream/60 disabled:opacity-60"
          >
            <IconRefresh className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Actualizar</span>
          </button>
          <Link
            href="/crm/cotizador"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-brand-charcoal bg-brand-charcoal px-3.5 text-xs font-bold text-brand-cream transition hover:bg-brand-charcoal/90"
          >
            <IconCalculator className="size-4 text-brand-gold" />
            <span>Abrir Cotizador</span>
          </Link>
          <button
            type="button"
            onClick={() => setNewDealOpen(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-gold px-4 text-xs font-bold text-brand-charcoal shadow-sm transition hover:brightness-95"
          >
            <IconPlus className="size-4" />
            <span>Nuevo Lead</span>
          </button>
        </div>
      </div>

      {demoToast && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900"
        >
          {demoToast}
        </div>
      )}

      {/* Demo / Learning Mode Banner */}
      {data.hasDemoData && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <DemoBadge />
              <span className="text-sm font-bold text-amber-950">
                Modo aprendizaje activo (1 evento de ejemplo)
              </span>
            </div>
            <p className="mt-1 text-xs text-amber-900/80">
              Este registro demuestra todos los campos del CRM, cotizador, cuotas 30/30/40 y actividades. Cuando ya domines la intranet, puedes eliminarlo sin afectar solicitudes reales.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {data.demoDealId && (
              <Link
                href={`/crm/eventos/${data.demoDealId}`}
                className="inline-flex min-h-9 items-center rounded-xl border border-amber-400/70 bg-white px-3.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100/70"
              >
                Explorar ejemplo →
              </Link>
            )}
            <button
              type="button"
              onClick={() => setDemoConfirmOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-amber-900 px-3.5 text-xs font-bold text-amber-50 transition hover:bg-amber-950"
            >
              <IconTrash className="size-3.5" />
              <span>Eliminar datos de prueba</span>
            </button>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-brand-gold/30 bg-brand-charcoal p-5 text-brand-cream shadow-md">
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-gold">
            Pipeline Activo
          </p>
          <p className="crm-tabular mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">
            {formatClp(data.kpis.activePipelineClp)}
          </p>
          <p className="mt-1.5 text-xs text-brand-cream/70">
            {data.kpis.activeDealsCount} oportunidad(es) · {data.kpis.openLeadsCount} lead(s) nuevo(s)
          </p>
        </div>

        <div className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-charcoal/60">
            Eventos Reservados
          </p>
          <p className="crm-tabular mt-2 text-2xl font-extrabold tracking-tight text-brand-charcoal sm:text-[28px]">
            {data.kpis.confirmedDealsCount}
          </p>
          <p className="mt-1.5 text-xs text-brand-charcoal/65">
            <strong className="crm-tabular text-brand-charcoal">
              {data.kpis.confirmedPaxTotal}
            </strong>{" "}
            PAX confirmados · Conv. {data.kpis.conversionRate}%
          </p>
        </div>

        <div className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800/80">
            Recaudado vs Por Cobrar
          </p>
          <p className="crm-tabular mt-2 text-2xl font-extrabold tracking-tight text-emerald-800 sm:text-[28px]">
            {formatClp(data.kpis.collectedClp)}
          </p>
          <p className="mt-1.5 text-xs text-brand-charcoal/65">
            Por cobrar:{" "}
            <strong className="crm-tabular text-brand-charcoal">
              {formatClp(data.kpis.pendingClp)}
            </strong>
            {data.kpis.overdueClp > 0 && (
              <span className="ml-1 font-bold text-red-700">
                (Venc: {formatClp(data.kpis.overdueClp)})
              </span>
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-charcoal/60">
            Cotizaciones & Clientes
          </p>
          <p className="crm-tabular mt-2 text-2xl font-extrabold tracking-tight text-brand-charcoal sm:text-[28px]">
            {data.kpis.totalQuotes}
          </p>
          <p className="mt-1.5 text-xs text-brand-charcoal/65">
            Ticket prom.:{" "}
            <strong className="crm-tabular text-brand-charcoal">
              {formatClp(data.kpis.averageTicketClp)}
            </strong>{" "}
            · {data.kpis.totalClients} clientes
          </p>
        </div>
      </div>

      {/* Funnel Bar */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="crm-heading font-bold text-brand-charcoal">
              Embudo de Eventos por Etapa
            </h2>
            <p className="text-xs text-brand-charcoal/60">
              Distribución actual de oportunidades y monto estimado en CLP
            </p>
          </div>
          <Link
            href="/crm/pipeline"
            className="text-xs font-bold text-brand-charcoal underline decoration-brand-gold decoration-2 underline-offset-4 hover:text-brand-ochre"
          >
            Ver Pipeline Kanban →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {DEAL_STAGES.map((stage) => {
            const agg = data.stageCounts.find((s) => s.stage === stage.id);
            const count = agg?.count ?? 0;
            const total = agg?.totalValueClp ?? 0;
            const pct =
              count > 0
                ? Math.max(20, Math.round((count / maxStageCount) * 100))
                : 0;
            return (
              <Link
                key={stage.id}
                href={`/crm/pipeline?stage=${stage.id}`}
                className={`group flex flex-col rounded-xl border p-2.5 transition hover:border-brand-gold hover:bg-brand-cream/60 ${
                  count > 0
                    ? "border-brand-charcoal/15 bg-brand-cream/40 shadow-xs"
                    : "border-brand-charcoal/8 bg-stone-50/60 opacity-65 hover:opacity-100"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: stage.dotColor }}
                  />
                  <span className="crm-tabular text-lg font-extrabold text-brand-charcoal">
                    {count}
                  </span>
                </div>
                <span className="mt-1 text-[11px] font-bold leading-tight text-brand-charcoal/85">
                  {stage.shortLabel}
                </span>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-brand-charcoal/10">
                  {pct > 0 && (
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: stage.dotColor }}
                    />
                  )}
                </div>
                <span className="crm-tabular mt-1.5 truncate text-[10px] font-semibold text-brand-charcoal/60">
                  {total > 0 ? formatClp(total) : "$0"}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        {/* Upcoming Events */}
        <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="crm-heading font-bold text-brand-charcoal">
              Próximos Eventos Activos
            </h2>
            <Link
              href="/crm/calendario"
              className="text-xs font-bold text-brand-ochre hover:underline"
            >
              Ver calendario →
            </Link>
          </div>

          {data.upcomingEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-brand-charcoal/15 bg-brand-cream/15 p-8 text-center">
              <p className="text-sm font-bold text-brand-charcoal">
                Tu intranet está limpia y lista para operar
              </p>
              <p className="mt-1 text-xs text-brand-charcoal/65">
                Cuando lleguen consultas desde la web o crees un nuevo lead, aparecerán aquí.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setNewDealOpen(true)}
                  className="rounded-xl bg-brand-gold px-4 py-2 text-xs font-bold text-brand-charcoal"
                >
                  + Crear primer evento
                </button>
                <Link
                  href="/crm/configuracion"
                  className="rounded-xl border border-brand-charcoal/15 bg-white px-4 py-2 text-xs font-bold text-brand-charcoal"
                >
                  Cargar ejemplo desde Configuración
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {data.upcomingEvents.map((ev) => {
                const targetVal =
                  ev.scheduledPaymentsClp > 0
                    ? ev.scheduledPaymentsClp
                    : ev.estimatedValueClp;
                const payPct =
                  targetVal > 0
                    ? Math.min(100, Math.round((ev.paidClp / targetVal) * 100))
                    : 0;
                return (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-brand-charcoal/10 bg-brand-cream/20 p-4 transition hover:border-brand-gold/70 hover:bg-brand-cream/40"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/crm/eventos/${ev.id}`}
                            className="text-sm font-bold text-brand-charcoal hover:text-brand-ochre hover:underline"
                          >
                            {ev.title}
                          </Link>
                          {ev.isDemo && <DemoBadge />}
                        </div>
                        <p className="mt-0.5 text-xs text-brand-charcoal/70">
                          {ev.clientName} · {ev.comuna || "Comuna por definir"}
                          {ev.venueName ? ` (${ev.venueName})` : ""}
                        </p>
                      </div>
                      <StageBadge stage={ev.stage} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-brand-charcoal/80">
                      <span className="font-semibold">
                        📅 {formatShortDateEs(ev.eventDate)}
                      </span>
                      <span className="crm-tabular font-semibold">
                        {ev.pax} PAX
                      </span>
                      {ev.meatTotalKg > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-brand-charcoal ring-1 ring-brand-charcoal/10">
                          <IconFlame className="size-3 text-brand-gold" />
                          {ev.meatTotalKg} kg carne
                        </span>
                      )}
                      {ev.totalStaff > 0 && (
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-brand-charcoal ring-1 ring-brand-charcoal/10">
                          {ev.totalStaff} equipo
                        </span>
                      )}
                      <span className="crm-tabular ml-auto font-extrabold text-brand-charcoal">
                        {formatClp(ev.estimatedValueClp)}
                      </span>
                    </div>

                    {targetVal > 0 && (
                      <div className="mt-3">
                        <div className="mb-1 flex justify-between text-[11px] text-brand-charcoal/65">
                          <span>Pagado: {formatClp(ev.paidClp)}</span>
                          <span className="crm-tabular font-bold">{payPct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-charcoal/10">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-all"
                            style={{ width: `${payPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-brand-charcoal/8 pt-2.5">
                      <Link
                        href={`/crm/eventos/${ev.id}`}
                        className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-brand-charcoal ring-1 ring-brand-charcoal/15 hover:bg-brand-cream"
                      >
                        Ver detalle
                      </Link>
                      <Link
                        href={
                          ev.latestQuoteId
                            ? `/crm/cotizador?quoteId=${ev.latestQuoteId}`
                            : `/crm/cotizador?dealId=${ev.id}`
                        }
                        className="rounded-lg bg-brand-gold/25 px-2.5 py-1.5 text-[11px] font-bold text-brand-charcoal hover:bg-brand-gold/40"
                      >
                        {ev.latestQuoteId ? "Editar cotización" : "Cotizar"}
                      </Link>
                      {ev.clientPhone && (
                        <a
                          href={buildDirectWhatsAppUrl(ev.clientPhone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-auto inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <IconWhatsApp className="size-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Recent Leads & Tasks */}
        <div className="space-y-6">
          {/* Open Follow-up Tasks */}
          <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="crm-heading font-bold text-brand-charcoal">
                Seguimientos Pendientes
              </h2>
              <span className="rounded-full bg-brand-cream px-2.5 py-0.5 text-[11px] font-bold text-brand-charcoal">
                {data.openTasks.length}
              </span>
            </div>

            {data.openTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-brand-charcoal/15 p-5 text-center text-xs text-brand-charcoal/60">
                Todo al día. No hay tareas pendientes.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {data.openTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-start gap-3 rounded-xl border border-brand-charcoal/10 bg-brand-cream/20 p-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleCompleteTask(task.id)}
                      title="Marcar completada"
                      aria-label={`Completar tarea ${task.title}`}
                      className="mt-0.5 shrink-0 text-brand-charcoal/40 transition hover:text-emerald-600"
                    >
                      <IconCheckCircle className="size-5" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ActivityBadge type={task.type} />
                        {task.isDemo && <DemoBadge />}
                        {task.dueAt && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-brand-charcoal/60">
                            <IconClock className="size-3" />
                            {formatRelativeDateTimeEs(task.dueAt)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-bold text-brand-charcoal">
                        {task.title}
                      </p>
                      <Link
                        href={`/crm/eventos/${task.dealId}`}
                        className="mt-0.5 block truncate text-[11px] font-medium text-brand-ochre hover:underline"
                      >
                        {task.dealTitle} · {task.clientName}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recent Leads */}
          <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="crm-heading font-bold text-brand-charcoal">
                Leads Recientes
              </h2>
              <Link
                href="/crm/pipeline?stage=nuevo_lead"
                className="text-xs font-bold text-brand-ochre hover:underline"
              >
                Ver todos →
              </Link>
            </div>

            {data.recentLeads.length === 0 ? (
              <p className="rounded-xl border border-dashed border-brand-charcoal/15 p-5 text-center text-xs text-brand-charcoal/60">
                Sin leads nuevos en este momento.
              </p>
            ) : (
              <ul className="divide-y divide-brand-charcoal/8">
                {data.recentLeads.map((lead) => (
                  <li key={lead.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/crm/eventos/${lead.id}`}
                          className="truncate text-xs font-bold text-brand-charcoal hover:text-brand-ochre hover:underline"
                        >
                          {lead.title}
                        </Link>
                        {lead.isDemo && <DemoBadge />}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-brand-charcoal/65">
                        {lead.pax} PAX · {lead.comuna || "Por confirmar"} ·{" "}
                        {formatShortDateEs(lead.eventDate)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {lead.clientPhone && (
                        <a
                          href={buildDirectWhatsAppUrl(
                            lead.clientPhone,
                            `¡Hola ${lead.clientName}! Te escribimos de Fuego de Patio respecto a tu solicitud.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Escribir por WhatsApp a ${lead.clientName}`}
                          className="inline-flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        >
                          <IconWhatsApp className="size-4" />
                        </a>
                      )}
                      <Link
                        href={`/crm/cotizador?dealId=${lead.id}`}
                        className="rounded-lg bg-brand-gold px-2.5 py-1.5 text-[11px] font-bold text-brand-charcoal hover:brightness-95"
                      >
                        Cotizar
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {newDealOpen && (
        <DealFormModal
          open={newDealOpen}
          onClose={() => setNewDealOpen(false)}
          onSaved={() => {
            void loadDashboard();
            router.refresh();
          }}
        />
      )}

      <ModalShell
        open={demoConfirmOpen}
        title="¿Eliminar datos de prueba?"
        subtitle="Esta acción solo borra registros marcados con etiqueta DEMO"
        onClose={() => !demoBusy && setDemoConfirmOpen(false)}
        maxWidth="max-w-md"
      >
        <p className="text-sm text-brand-charcoal/80">
          Se eliminará el cliente, evento, cotización, cuotas y actividades de ejemplo.{" "}
          <strong>Cualquier lead real o evento creado por tu equipo permanecerá intacto.</strong>
        </p>
        <p className="mt-2 text-xs text-brand-charcoal/60">
          Podrás volver a cargar el ejemplo más tarde desde Configuración si lo necesitas.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={demoBusy}
            onClick={() => setDemoConfirmOpen(false)}
            className="min-h-10 rounded-xl border border-brand-charcoal/20 px-4 text-xs font-bold"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={demoBusy}
            onClick={() => void handleClearDemo()}
            className="min-h-10 rounded-xl bg-amber-900 px-5 text-xs font-bold text-amber-50 hover:bg-amber-950 disabled:opacity-60"
          >
            {demoBusy ? "Eliminando..." : "Sí, eliminar ejemplo"}
          </button>
        </div>
      </ModalShell>
    </div>
  );
}
