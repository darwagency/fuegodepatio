"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CLIENT_TYPES,
  LEAD_SOURCES,
  buildDirectWhatsAppUrl,
  formatClp,
  getClientTypeLabel,
  getLeadSourceLabel,
} from "@/lib/crm/constants";
import { DemoBadge } from "./CrmBadges";
import { IconPlus, IconSearch, IconWhatsApp } from "./CrmIcons";
import ClientFormModal from "./ClientFormModal";
import type { CrmClientRow } from "./types";

export default function ClientsView({
  initialClients,
}: {
  initialClients?: CrmClientRow[];
}) {
  const [clients, setClients] = useState<CrmClientRow[]>(initialClients ?? []);
  const [loading, setLoading] = useState(!initialClients);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("todos");
  const [sourceFilter, setSourceFilter] = useState("todos");
  const [modalOpen, setModalOpen] = useState(false);
  const skipInitialFetchRef = useRef(Boolean(initialClients));

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (typeFilter !== "todos") qs.set("clientType", typeFilter);
      if (sourceFilter !== "todos") qs.set("source", sourceFilter);
      const res = await fetch(`/api/crm/clients?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setClients(json.clients || []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, sourceFilter, typeFilter]);

  useEffect(() => {
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }
    const t = window.setTimeout(() => void loadClients(), 180);
    return () => window.clearTimeout(t);
  }, [loadClients]);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-ochre">
            Base de Datos
          </p>
          <h1 className="crm-display mt-1 text-2xl font-bold text-brand-charcoal sm:text-3xl">
            Clientes y Prospectos
          </h1>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            Directorio consolidado con historial de eventos y valor total contratado.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-gold px-4 text-xs font-bold text-brand-charcoal shadow-sm transition hover:brightness-95"
        >
          <IconPlus className="size-4" />
          <span>Nuevo Cliente</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-brand-charcoal/10 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-charcoal/40" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, empresa, teléfono, correo o comuna..."
            className="min-h-10 w-full rounded-xl border border-brand-charcoal/15 bg-brand-cream/25 pl-9 pr-3 text-sm focus:border-brand-gold focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="min-h-10 rounded-xl border border-brand-charcoal/15 bg-white px-3 text-xs font-semibold"
        >
          <option value="todos">Todos los tipos</option>
          {CLIENT_TYPES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="min-h-10 rounded-xl border border-brand-charcoal/15 bg-white px-3 text-xs font-semibold"
        >
          <option value="todos">Todos los orígenes</option>
          {LEAD_SOURCES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {/* Directory */}
      <div className="overflow-hidden rounded-2xl border border-brand-charcoal/10 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-brand-charcoal/10 bg-brand-cream/40 text-[11px] font-bold uppercase tracking-wider text-brand-charcoal/70">
              <tr>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Contacto</th>
                <th className="px-4 py-3">Tipo / Origen</th>
                <th className="px-4 py-3 text-center">Eventos</th>
                <th className="px-4 py-3 text-right">Valor Pipeline</th>
                <th className="px-4 py-3 text-right">Recaudado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-charcoal/8">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-brand-charcoal/55">
                    Cargando clientes...
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-brand-charcoal/55">
                    No se encontraron clientes.
                  </td>
                </tr>
              ) : (
                clients.map((c) => (
                  <tr key={c.id} className="hover:bg-brand-cream/20">
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/crm/clientes/${c.id}`}
                          className="font-bold text-brand-charcoal hover:text-brand-ochre hover:underline"
                        >
                          {c.name}
                        </Link>
                        {c.isDemo && <DemoBadge />}
                      </div>
                      <p className="text-[11px] text-brand-charcoal/60">
                        {c.company ? `${c.company} · ` : ""}
                        {c.comuna || "Comuna por definir"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-brand-charcoal/80">
                      <p>{c.phone || "Sin teléfono"}</p>
                      <p className="text-[11px] text-brand-charcoal/55">
                        {c.email || "Sin correo"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-full bg-brand-cream px-2 py-0.5 text-[10px] font-bold text-brand-charcoal">
                        {getClientTypeLabel(c.clientType)}
                      </span>
                      <p className="mt-1 text-[10px] text-brand-charcoal/60">
                        {getLeadSourceLabel(c.source)}
                      </p>
                    </td>
                    <td className="crm-tabular px-4 py-3 text-center font-bold">
                      {c.dealsCount}
                    </td>
                    <td className="crm-tabular px-4 py-3 text-right font-bold text-brand-charcoal">
                      {formatClp(c.totalValueClp)}
                    </td>
                    <td className="crm-tabular px-4 py-3 text-right font-semibold text-emerald-700">
                      {formatClp(c.collectedClp)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {c.phone && (
                          <a
                            href={buildDirectWhatsAppUrl(c.phone)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp ${c.name}`}
                            className="inline-flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          >
                            <IconWhatsApp className="size-3.5" />
                          </a>
                        )}
                        <Link
                          href={`/crm/clientes/${c.id}`}
                          className="rounded-lg border border-brand-charcoal/15 px-2.5 py-1.5 text-[11px] font-bold hover:bg-brand-cream"
                        >
                          Ficha
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <ClientFormModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onSaved={() => void loadClients()}
        />
      )}
    </div>
  );
}
