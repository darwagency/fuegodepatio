"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { calculateQuote } from "@/lib/cotizador/calculator";
import { exportQuoteToPdf } from "@/lib/cotizador/pdf";
import {
  FORMAT_LABEL_MAP,
  QUOTE_STATUSES,
  formatClp,
  formatShortDateEs,
  type CrmQuoteStatus,
} from "@/lib/crm/constants";
import { DemoBadge, QuoteStatusBadge } from "./CrmBadges";
import {
  IconCalculator,
  IconCopy,
  IconDownload,
  IconPlus,
  IconSearch,
} from "./CrmIcons";
import type { CrmQuoteRow } from "./types";

export default function QuotesListView({
  initialQuotes,
}: {
  initialQuotes?: CrmQuoteRow[];
}) {
  const router = useRouter();
  const [quotes, setQuotes] = useState<CrmQuoteRow[]>(initialQuotes ?? []);
  const [loading, setLoading] = useState(!initialQuotes);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const skipInitialFetchRef = useRef(Boolean(initialQuotes));

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3000);
  };

  const loadQuotes = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "todos") qs.set("status", statusFilter);
      if (search.trim()) qs.set("search", search.trim());
      const res = await fetch(`/api/crm/quotes?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setQuotes(json.quotes || []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }
    const t = window.setTimeout(() => void loadQuotes(), 180);
    return () => window.clearTimeout(t);
  }, [loadQuotes]);

  const handleStatusChange = async (quoteId: number, status: CrmQuoteStatus) => {
    const res = await fetch(`/api/crm/quotes/${quoteId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast("Estado actualizado");
      void loadQuotes();
    }
  };

  const handleDownloadPdf = async (quoteId: number) => {
    setBusyId(quoteId);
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
      setBusyId(null);
    }
  };

  const handleDuplicate = async (quoteId: number) => {
    setBusyId(quoteId);
    try {
      const res = await fetch(`/api/crm/quotes/${quoteId}`);
      if (!res.ok) return;
      const json = await res.json();
      const q = json.quote as CrmQuoteRow | undefined;
      if (!q?.documentJson) return;

      const saveRes = await fetch("/api/crm/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document: q.documentJson,
          dealId: q.dealId,
          clientId: q.clientId,
          autoCreateDeal: false,
          createNewVersion: true,
          status: "borrador",
        }),
      });
      if (saveRes.ok) {
        const saved = await saveRes.json();
        showToast(`Nueva versión creada: ${saved.quote.quoteNumber}`);
        router.push(`/crm/cotizador?quoteId=${saved.quote.id}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-ochre">
            Propuestas Comerciales
          </p>
          <h1 className="crm-display mt-1 text-2xl font-bold text-brand-charcoal sm:text-3xl">
            Cotizaciones Guardadas
          </h1>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            Historial completo sincronizado con Neon Postgres y vinculado al Cotizador.
          </p>
        </div>

        <Link
          href="/crm/cotizador"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-gold px-4 text-xs font-bold text-brand-charcoal shadow-sm transition hover:brightness-95"
        >
          <IconPlus className="size-4" />
          <span>Nueva Cotización</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-brand-charcoal/10 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-charcoal/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar folio, cliente, título o comuna..."
            className="min-h-10 w-full rounded-xl border border-brand-charcoal/15 bg-brand-cream/25 pl-9 pr-3 text-sm focus:border-brand-gold focus:bg-white focus:outline-none"
          />
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setStatusFilter("todos")}
            className={`min-h-9 shrink-0 rounded-full px-3 text-xs font-bold transition ${
              statusFilter === "todos"
                ? "bg-brand-charcoal text-brand-gold"
                : "bg-brand-cream/50 text-brand-charcoal/75 hover:bg-brand-cream"
            }`}
          >
            Todas
          </button>
          {QUOTE_STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStatusFilter(s.id)}
              className={`min-h-9 shrink-0 rounded-full px-3 text-xs font-bold transition ${
                statusFilter === s.id
                  ? "bg-brand-charcoal text-brand-gold"
                  : "bg-brand-cream/50 text-brand-charcoal/75 hover:bg-brand-cream"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-brand-charcoal/10 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="border-b border-brand-charcoal/10 bg-brand-cream/40 text-[11px] font-bold uppercase tracking-wider text-brand-charcoal/70">
              <tr>
                <th className="px-4 py-3">Folio</th>
                <th className="px-4 py-3">Cliente / Evento</th>
                <th className="px-4 py-3">Formato</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">PAX</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-charcoal/8">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-brand-charcoal/55">
                    Cargando cotizaciones...
                  </td>
                </tr>
              ) : quotes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-brand-charcoal/55">
                    No hay cotizaciones registradas con ese filtro.
                  </td>
                </tr>
              ) : (
                quotes.map((q) => (
                  <tr key={q.id} className="hover:bg-brand-cream/20">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-brand-charcoal">
                          {q.quoteNumber}
                        </span>
                        <span className="rounded bg-brand-charcoal/8 px-1.5 py-0.5 text-[10px] font-bold text-brand-charcoal/65">
                          v{q.version}
                        </span>
                        {q.isDemo && <DemoBadge />}
                      </div>
                      <p className="text-[10px] text-brand-charcoal/55">
                        {formatShortDateEs(q.eventDate)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-brand-charcoal">
                        {q.clientName || "Sin nombre"}
                      </p>
                      <p className="text-[11px] text-brand-charcoal/65">
                        {q.eventTitle}
                        {q.dealId && (
                          <>
                            {" "}
                            ·{" "}
                            <Link
                              href={`/crm/eventos/${q.dealId}`}
                              className="font-semibold text-brand-ochre hover:underline"
                            >
                              Ver evento
                            </Link>
                          </>
                        )}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-brand-charcoal/80">
                      {FORMAT_LABEL_MAP.get(q.format) || q.format}
                      {q.meatTotalKg > 0 && (
                        <p className="text-[10px] text-brand-charcoal/55">
                          {q.meatTotalKg} kg carne · {q.totalStaff} equipo
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <QuoteStatusBadge status={q.status} />
                        <select
                          value={q.status}
                          onChange={(e) =>
                            void handleStatusChange(
                              q.id,
                              e.target.value as CrmQuoteStatus
                            )
                          }
                          aria-label={`Estado de ${q.quoteNumber}`}
                          className="rounded border border-brand-charcoal/12 bg-white px-1.5 py-0.5 text-[10px] font-semibold"
                        >
                          {QUOTE_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="crm-tabular px-4 py-3 text-right font-semibold">
                      {q.pax}
                    </td>
                    <td className="crm-tabular px-4 py-3 text-right whitespace-nowrap">
                      <p className="font-extrabold text-brand-charcoal">
                        {formatClp(q.totalClp)}
                      </p>
                      <p className="text-[10px] text-brand-charcoal/55">
                        {q.includeIva ? "c/ IVA" : "Neto"} · {formatClp(q.pricePerPaxClp)}/pax
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/crm/cotizador?quoteId=${q.id}`}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-brand-charcoal px-2.5 text-[11px] font-bold text-brand-cream hover:bg-brand-charcoal/90"
                        >
                          <IconCalculator className="size-3.5 text-brand-gold" />
                          <span>Editar</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleDownloadPdf(q.id)}
                          disabled={busyId === q.id}
                          title="Descargar PDF"
                          aria-label={`Descargar PDF ${q.quoteNumber}`}
                          className="inline-flex size-8 items-center justify-center rounded-lg border border-brand-charcoal/15 text-brand-charcoal hover:bg-brand-cream disabled:opacity-50"
                        >
                          <IconDownload className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDuplicate(q.id)}
                          disabled={busyId === q.id}
                          title="Duplicar como nueva versión (v+1)"
                          aria-label={`Duplicar ${q.quoteNumber}`}
                          className="inline-flex size-8 items-center justify-center rounded-lg border border-brand-charcoal/15 text-brand-charcoal hover:bg-brand-cream disabled:opacity-50"
                        >
                          <IconCopy className="size-3.5" />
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
