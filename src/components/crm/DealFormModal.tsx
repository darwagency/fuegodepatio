"use client";

import React, { useEffect, useState } from "react";
import {
  CLIENT_TYPES,
  DEAL_STAGES,
  EVENT_TYPE_OPTIONS,
  LEAD_SOURCES,
  PRIORITY_OPTIONS,
  type ClientType,
  type DealPriority,
  type DealStage,
  type LeadSource,
} from "@/lib/crm/constants";
import { WORK_SPACE_OPTIONS } from "@/lib/cotizador/catalog";
import { ModalShell } from "./CrmBadges";
import type { CrmClientRow, CrmDealRow } from "./types";

interface DealFormModalProps {
  open: boolean;
  clients?: Pick<CrmClientRow, "id" | "name" | "company" | "phone">[];
  defaultStage?: DealStage;
  defaultClientId?: number;
  initial?: Partial<CrmDealRow> | null;
  onClose: () => void;
  onSaved: (deal: CrmDealRow) => void;
}

const GASTRONOMY_OPTIONS = [
  "Buffet del Asador",
  "Piqueo Parrilla",
  "Cóctel Extendido",
  "Servicio de Barra",
  "Cordero al palo",
];

const EXTRAS_OPTIONS = [
  "Producción Integral",
  "Carpas",
  "Generadores",
  "Iluminación",
  "Estufas",
  "Animación",
  "Mobiliario",
];

export default function DealFormModal({
  open,
  clients = [],
  defaultStage = "nuevo_lead",
  defaultClientId,
  initial,
  onClose,
  onSaved,
}: DealFormModalProps) {
  const isEdit = Boolean(initial?.id);
  const [loadedClients, setLoadedClients] = useState<
    Pick<CrmClientRow, "id" | "name" | "company" | "phone">[]
  >(clients);
  const [loadingClients, setLoadingClients] = useState(false);

  const [clientMode, setClientMode] = useState<"existing" | "new">(
    isEdit || defaultClientId || clients.length > 0 ? "existing" : "new"
  );
  const [clientId, setClientId] = useState<string>(
    String(initial?.clientId ?? defaultClientId ?? clients[0]?.id ?? "")
  );

  useEffect(() => {
    if (!open || isEdit || defaultClientId || clients.length > 0) return;
    let active = true;
    const t = window.setTimeout(async () => {
      setLoadingClients(true);
      try {
        const res = await fetch("/api/crm/clients", { cache: "no-store" });
        if (res.ok && active) {
          const json = (await res.json()) as {
            clients?: Pick<CrmClientRow, "id" | "name" | "company" | "phone">[];
          };
          const list = json.clients || [];
          setLoadedClients(list);
          if (list.length > 0) {
            setClientMode("existing");
            setClientId((prev) => prev || String(list[0].id));
          }
        }
      } finally {
        if (active) setLoadingClients(false);
      }
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [clients.length, defaultClientId, isEdit, open]);

  const effectiveClients = clients.length > 0 ? clients : loadedClients;

  // Inline new client fields
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientType, setNewClientType] = useState<ClientType>("particular");
  const [newClientSource, setNewClientSource] = useState<LeadSource>("whatsapp");

  // Deal fields
  const [title, setTitle] = useState(initial?.title ?? "");
  const [stage, setStage] = useState<DealStage>(initial?.stage ?? defaultStage);
  const [priority, setPriority] = useState<DealPriority>(
    initial?.priority ?? "media"
  );
  const [eventType, setEventType] = useState(initial?.eventType ?? "matrimonio");
  const [eventTypeCustom, setEventTypeCustom] = useState(
    initial?.eventTypeCustom ?? ""
  );
  const [eventDate, setEventDate] = useState(
    initial?.eventDate ? String(initial.eventDate).slice(0, 10) : ""
  );
  const [timeRange, setTimeRange] = useState(initial?.timeRange ?? "");
  const [comuna, setComuna] = useState(initial?.comuna ?? "");
  const [venueName, setVenueName] = useState(initial?.venueName ?? "");
  const [workSpace, setWorkSpace] = useState(initial?.workSpace ?? "");
  const [pax, setPax] = useState(String(initial?.pax ?? 60));
  const [channel, setChannel] = useState(initial?.channel ?? "directo");
  const [estimatedValueClp, setEstimatedValueClp] = useState(
    initial?.estimatedValueClp !== undefined
      ? String(initial.estimatedValueClp)
      : "0"
  );
  const [gastronomy, setGastronomy] = useState<string[]>(
    initial?.interestedGastronomy ?? []
  );
  const [extras, setExtras] = useState<string[]>(
    initial?.interestedExtras ?? []
  );
  const [nextFollowUpAt, setNextFollowUpAt] = useState(
    initial?.nextFollowUpAt
      ? String(initial.nextFollowUpAt).slice(0, 10)
      : ""
  );
  const [lostReason, setLostReason] = useState(initial?.lostReason ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toggleArr = (
    current: string[],
    value: string,
    setter: (next: string[]) => void
  ) => {
    setter(
      current.includes(value)
        ? current.filter((x) => x !== value)
        : [...current, value]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Ingresa un título para el evento u oportunidad.");
      return;
    }
    if (!isEdit && clientMode === "existing" && !clientId) {
      setError("Selecciona un cliente o crea uno nuevo.");
      return;
    }
    if (!isEdit && clientMode === "new" && !newClientName.trim()) {
      setError("Ingresa el nombre del nuevo cliente.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        stage,
        priority,
        eventType,
        eventTypeCustom: eventType === "otro" ? eventTypeCustom.trim() : "",
        eventDate: eventDate || null,
        timeRange: timeRange.trim(),
        comuna: comuna.trim(),
        venueName: venueName.trim(),
        workSpace: workSpace.trim(),
        pax: Math.max(1, Math.round(Number(pax) || 50)),
        channel,
        estimatedValueClp: Math.max(0, Math.round(Number(estimatedValueClp) || 0)),
        interestedGastronomy: gastronomy,
        interestedExtras: extras,
        nextFollowUpAt: nextFollowUpAt
          ? new Date(`${nextFollowUpAt}T12:00:00Z`).toISOString()
          : null,
        lostReason: stage === "perdido" ? lostReason.trim() : "",
        notes: notes.trim(),
      };

      if (!isEdit) {
        if (clientMode === "existing") {
          payload.clientId = Number(clientId);
        } else {
          payload.newClient = {
            name: newClientName.trim(),
            phone: newClientPhone.trim(),
            email: newClientEmail.trim(),
            comuna: comuna.trim(),
            clientType: newClientType,
            source: newClientSource,
          };
        }
      }

      const url = isEdit ? `/api/crm/deals/${initial!.id}` : "/api/crm/deals";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo guardar el evento.");
        return;
      }
      onSaved(data.deal);
      onClose();
    } catch {
      setError("Error de red al guardar el evento.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "min-h-11 w-full rounded-xl border border-brand-charcoal/20 bg-white px-3.5 text-sm text-brand-charcoal focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30";

  return (
    <ModalShell
      open={open}
      title={isEdit ? "Editar evento / oportunidad" : "Nuevo lead / evento"}
      subtitle="Asocia un cliente y registra los datos clave del servicio"
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
            {error}
          </div>
        )}

        {!isEdit && (
          <div className="rounded-2xl border border-brand-charcoal/10 bg-brand-cream/35 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-charcoal/75">
                Cliente
              </span>
              <div className="inline-flex rounded-xl border border-brand-charcoal/15 bg-white p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setClientMode("existing")}
                  disabled={effectiveClients.length === 0 && !loadingClients}
                  className={`rounded-lg px-3 py-1.5 transition disabled:opacity-40 ${
                    clientMode === "existing"
                      ? "bg-brand-charcoal text-brand-cream"
                      : "text-brand-charcoal/70"
                  }`}
                >
                  Existente
                </button>
                <button
                  type="button"
                  onClick={() => setClientMode("new")}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    clientMode === "new"
                      ? "bg-brand-charcoal text-brand-cream"
                      : "text-brand-charcoal/70"
                  }`}
                >
                  Nuevo cliente
                </button>
              </div>
            </div>

            {clientMode === "existing" ? (
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                required
                className={inputClass}
              >
                <option value="">
                  {loadingClients ? "Cargando clientes..." : "Selecciona un cliente..."}
                </option>
                {effectiveClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.company ? ` · ${c.company}` : ""}
                    {c.phone ? ` (${c.phone})` : ""}
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80 sm:col-span-2">
                  Nombre cliente / novios *
                  <input
                    type="text"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    placeholder="Ej: Sofía & Martín"
                    required
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
                  Teléfono / WhatsApp
                  <input
                    type="tel"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    placeholder="+56 9 ..."
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
                  Correo
                  <input
                    type="email"
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    placeholder="correo@ejemplo.cl"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
                  Tipo de cliente
                  <select
                    value={newClientType}
                    onChange={(e) =>
                      setNewClientType(e.target.value as ClientType)
                    }
                    className={inputClass}
                  >
                    {CLIENT_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
                  Origen
                  <select
                    value={newClientSource}
                    onChange={(e) =>
                      setNewClientSource(e.target.value as LeadSource)
                    }
                    className={inputClass}
                  >
                    {LEAD_SOURCES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80 sm:col-span-2">
            Título del evento / oportunidad *
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Matrimonio Sofía & Martín · 100 PAX"
              required
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Etapa en pipeline
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as DealStage)}
              className={inputClass}
            >
              {DEAL_STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Prioridad
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as DealPriority)}
              className={inputClass}
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Tipo de evento
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className={inputClass}
            >
              {EVENT_TYPE_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Fecha del evento
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className={inputClass}
            />
          </label>

          {eventType === "otro" && (
            <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80 sm:col-span-2">
              Especificar tipo de evento
              <input
                type="text"
                value={eventTypeCustom}
                onChange={(e) => setEventTypeCustom(e.target.value)}
                placeholder="Ej: Graduación, bautizo, fiesta de fin de año..."
                className={inputClass}
              />
            </label>
          )}

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Comuna
            <input
              type="text"
              value={comuna}
              onChange={(e) => setComuna(e.target.value)}
              placeholder="Ej: Concepción / Yumbel"
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Cantidad invitados (PAX)
            <input
              type="number"
              min={1}
              max={5000}
              value={pax}
              onChange={(e) => setPax(e.target.value)}
              className={`${inputClass} crm-tabular`}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Recinto / Venue
            <input
              type="text"
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              placeholder="Ej: Granja Matilde, Club Militar..."
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Espacio de trabajo
            <select
              value={workSpace}
              onChange={(e) => setWorkSpace(e.target.value)}
              className={inputClass}
            >
              <option value="">Por definir</option>
              {WORK_SPACE_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Horario
            <input
              type="text"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              placeholder="Ej: 13:00 a 01:00 hrs"
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Canal comercial
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className={inputClass}
            >
              <option value="directo">Directo</option>
              <option value="web">Web</option>
              <option value="matrimonios_cl">Matrimonios.cl (-3%)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Valor estimado (CLP)
            <input
              type="number"
              min={0}
              value={estimatedValueClp}
              onChange={(e) => setEstimatedValueClp(e.target.value)}
              className={`${inputClass} crm-tabular`}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Próximo seguimiento
            <input
              type="date"
              value={nextFollowUpAt}
              onChange={(e) => setNextFollowUpAt(e.target.value)}
              className={inputClass}
            />
          </label>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-brand-charcoal/80">
            Gastronomía de interés
          </p>
          <div className="flex flex-wrap gap-1.5">
            {GASTRONOMY_OPTIONS.map((item) => {
              const active = gastronomy.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleArr(gastronomy, item, setGastronomy)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? "border-brand-gold bg-brand-gold text-brand-charcoal"
                      : "border-brand-charcoal/15 bg-brand-cream/30 text-brand-charcoal/80 hover:border-brand-gold/60"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-brand-charcoal/80">
            Servicios adicionales de interés
          </p>
          <div className="flex flex-wrap gap-1.5">
            {EXTRAS_OPTIONS.map((item) => {
              const active = extras.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleArr(extras, item, setExtras)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? "border-brand-charcoal bg-brand-charcoal text-brand-cream"
                      : "border-brand-charcoal/15 bg-white text-brand-charcoal/80 hover:border-brand-charcoal/40"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        {stage === "perdido" && (
          <label className="block space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Motivo de pérdida
            <input
              type="text"
              value={lostReason}
              onChange={(e) => setLostReason(e.target.value)}
              placeholder="Ej: Fecha ocupada, presupuesto, eligió otro proveedor..."
              className={inputClass}
            />
          </label>
        )}

        <label className="block space-y-1 text-xs font-semibold text-brand-charcoal/80">
          Notas internas
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Requerimientos del recinto, alergias, observaciones comerciales..."
            className="w-full rounded-xl border border-brand-charcoal/20 bg-white px-3.5 py-2 text-sm text-brand-charcoal focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
          />
        </label>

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
            {saving ? "Guardando..." : isEdit ? "Guardar cambios" : "Crear evento"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
