"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  buildDirectWhatsAppUrl,
  formatClp,
  formatRelativeDateTimeEs,
  formatShortDateEs,
  getClientTypeLabel,
  getLeadSourceLabel,
} from "@/lib/crm/constants";
import { ActivityBadge, DemoBadge, QuoteStatusBadge, StageBadge } from "./CrmBadges";
import {
  IconArrowLeft,
  IconEdit,
  IconMail,
  IconPhone,
  IconPlus,
  IconTrash,
  IconWhatsApp,
} from "./CrmIcons";
import ClientFormModal from "./ClientFormModal";
import DealFormModal from "./DealFormModal";
import type {
  CrmActivityRow,
  CrmClientRow,
  CrmDealRow,
  CrmQuoteRow,
} from "./types";

interface ClientDetailPayload {
  client: CrmClientRow;
  deals: CrmDealRow[];
  quotes: CrmQuoteRow[];
  activities: CrmActivityRow[];
}

export default function ClientDetailView({
  clientId,
  initialData,
}: {
  clientId: number;
  initialData?: ClientDetailPayload | null;
}) {
  const router = useRouter();
  const [data, setData] = useState<ClientDetailPayload | null>(
    initialData ?? null
  );
  const [loading, setLoading] = useState(!initialData);
  const [editOpen, setEditOpen] = useState(false);
  const [newDealOpen, setNewDealOpen] = useState(false);

  const loadClient = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/crm/clients/${clientId}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as ClientDetailPayload;
        setData(json);
      } else {
        setData(null);
      }
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    if (initialData) return;
    const t = window.setTimeout(() => void loadClient(), 0);
    return () => window.clearTimeout(t);
  }, [initialData, loadClient]);

  const handleDelete = async () => {
    if (!window.confirm("¿Eliminar este cliente y todos sus eventos asociados?")) {
      return;
    }
    const res = await fetch(`/api/crm/clients/${clientId}`, { method: "DELETE" });
    if (res.ok) router.push("/crm/clientes");
  };

  if (loading && !data) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white/80" />;
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-900">
        <p className="font-bold">Cliente no encontrado.</p>
        <Link
          href="/crm/clientes"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-charcoal px-4 py-2 text-xs font-bold text-brand-cream"
        >
          <IconArrowLeft className="size-3.5" />
          Volver a Clientes
        </Link>
      </div>
    );
  }

  const { client, deals, quotes, activities } = data;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/crm/clientes"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-charcoal/65 hover:text-brand-charcoal"
          >
            <IconArrowLeft className="size-3.5" />
            <span>Clientes</span>
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <h1 className="crm-display text-2xl font-bold text-brand-charcoal sm:text-3xl">
              {client.name}
            </h1>
            {client.isDemo && <DemoBadge />}
          </div>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            {getClientTypeLabel(client.clientType)} · Origen:{" "}
            {getLeadSourceLabel(client.source)}
            {client.company ? ` · ${client.company}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setNewDealOpen(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-gold px-4 text-xs font-bold text-brand-charcoal shadow-sm"
          >
            <IconPlus className="size-4" />
            <span>Nuevo Evento</span>
          </button>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-brand-charcoal/20 bg-white px-3.5 text-xs font-bold text-brand-charcoal"
          >
            <IconEdit className="size-3.5" />
            <span>Editar</span>
          </button>
          <button
            type="button"
            onClick={handleDelete}
            aria-label="Eliminar cliente"
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-red-200 bg-white px-3 text-red-700 hover:bg-red-50"
          >
            <IconTrash className="size-4" />
          </button>
        </div>
      </div>

      {/* Contact + KPIs */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-brand-charcoal/10 bg-brand-charcoal p-5 text-brand-cream lg:col-span-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div>
              <span className="text-brand-gold text-[10px] font-bold uppercase tracking-wider">
                Teléfono
              </span>
              <p className="mt-0.5 font-semibold text-white">
                {client.phone || "No registrado"}
              </p>
            </div>
            <div>
              <span className="text-brand-gold text-[10px] font-bold uppercase tracking-wider">
                Correo
              </span>
              <p className="mt-0.5 font-semibold text-white">
                {client.email || "No registrado"}
              </p>
            </div>
            <div>
              <span className="text-brand-gold text-[10px] font-bold uppercase tracking-wider">
                Comuna
              </span>
              <p className="mt-0.5 font-semibold text-white">
                {client.comuna || "Por definir"}
              </p>
            </div>
            <div>
              <span className="text-brand-gold text-[10px] font-bold uppercase tracking-wider">
                RUT
              </span>
              <p className="mt-0.5 font-semibold text-white">
                {client.rut || "No registrado"}
              </p>
            </div>
          </div>

          {client.notes && (
            <p className="mt-4 rounded-xl bg-white/8 px-3.5 py-2.5 text-xs text-brand-cream/85">
              {client.notes}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {client.phone && (
              <a
                href={buildDirectWhatsAppUrl(client.phone)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white"
              >
                <IconWhatsApp className="size-3.5" />
                <span>WhatsApp</span>
              </a>
            )}
            {client.phone && (
              <a
                href={`tel:${client.phone}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-brand-cream/20 bg-white/10 px-3.5 text-xs font-bold text-brand-cream"
              >
                <IconPhone className="size-3.5" />
                <span>Llamar</span>
              </a>
            )}
            {client.email && (
              <a
                href={`mailto:${client.email}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-brand-cream/20 bg-white/10 px-3.5 text-xs font-bold text-brand-cream"
              >
                <IconMail className="size-3.5" />
                <span>Correo</span>
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <div className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-brand-charcoal/55">
              Valor Pipeline
            </p>
            <p className="crm-tabular mt-1 text-2xl font-extrabold text-brand-charcoal">
              {formatClp(client.totalValueClp)}
            </p>
            <p className="text-[11px] text-brand-charcoal/65">
              {client.dealsCount} evento(s) · {client.quotesCount} cotización(es)
            </p>
          </div>
          <div className="rounded-2xl border border-brand-charcoal/10 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800/80">
              Total Recaudado
            </p>
            <p className="crm-tabular mt-1 text-2xl font-extrabold text-emerald-800">
              {formatClp(client.collectedClp)}
            </p>
          </div>
        </div>
      </div>

      {/* Deals & Quotes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
          <h2 className="crm-heading mb-3 font-bold text-brand-charcoal">
            Eventos ({deals.length})
          </h2>
          {deals.length === 0 ? (
            <p className="py-6 text-center text-xs text-brand-charcoal/55">
              Sin eventos aún.
            </p>
          ) : (
            <div className="space-y-2.5">
              {deals.map((d) => (
                <Link
                  key={d.id}
                  href={`/crm/eventos/${d.id}`}
                  className="block rounded-xl border border-brand-charcoal/10 bg-brand-cream/20 p-3.5 transition hover:border-brand-gold"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-brand-charcoal">
                      {d.title}
                    </span>
                    <StageBadge stage={d.stage} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-brand-charcoal/70">
                    <span>
                      {formatShortDateEs(d.eventDate)} · {d.pax} PAX
                    </span>
                    <span className="crm-tabular font-bold text-brand-charcoal">
                      {formatClp(d.estimatedValueClp)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
          <h2 className="crm-heading mb-3 font-bold text-brand-charcoal">
            Cotizaciones ({quotes.length})
          </h2>
          {quotes.length === 0 ? (
            <p className="py-6 text-center text-xs text-brand-charcoal/55">
              Sin cotizaciones aún.
            </p>
          ) : (
            <div className="space-y-2.5">
              {quotes.map((q) => (
                <Link
                  key={q.id}
                  href={`/crm/cotizador?quoteId=${q.id}`}
                  className="block rounded-xl border border-brand-charcoal/10 bg-brand-cream/20 p-3.5 transition hover:border-brand-gold"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-brand-charcoal">
                      {q.quoteNumber} (v{q.version})
                    </span>
                    <QuoteStatusBadge status={q.status} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-brand-charcoal/70">
                    <span>{q.eventTitle || "Sin título"}</span>
                    <span className="crm-tabular font-bold text-brand-charcoal">
                      {formatClp(q.totalClp)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Activities */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
        <h2 className="crm-heading mb-3 font-bold text-brand-charcoal">
          Historial de Actividad
        </h2>
        {activities.length === 0 ? (
          <p className="py-4 text-center text-xs text-brand-charcoal/55">
            Sin registros en bitácora.
          </p>
        ) : (
          <div className="divide-y divide-brand-charcoal/8">
            {activities.map((a) => (
              <div key={a.id} className="py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <ActivityBadge type={a.type} />
                  <span className="font-bold text-brand-charcoal">{a.title}</span>
                  <span className="ml-auto text-[10px] text-brand-charcoal/50">
                    {formatRelativeDateTimeEs(a.createdAt)}
                  </span>
                </div>
                {a.body && (
                  <p className="mt-1 text-brand-charcoal/75">{a.body}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {editOpen && (
        <ClientFormModal
          open={editOpen}
          initial={client}
          onClose={() => setEditOpen(false)}
          onSaved={() => void loadClient()}
        />
      )}

      {newDealOpen && (
        <DealFormModal
          open={newDealOpen}
          defaultClientId={client.id}
          clients={[client]}
          onClose={() => setNewDealOpen(false)}
          onSaved={(deal) => router.push(`/crm/eventos/${deal.id}`)}
        />
      )}
    </div>
  );
}
