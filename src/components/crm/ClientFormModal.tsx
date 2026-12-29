"use client";

import React, { useState } from "react";
import {
  CLIENT_TYPES,
  LEAD_SOURCES,
  type ClientType,
  type LeadSource,
} from "@/lib/crm/constants";
import { ModalShell } from "./CrmBadges";
import type { CrmClientRow } from "./types";

interface ClientFormModalProps {
  open: boolean;
  initial?: Partial<CrmClientRow> | null;
  onClose: () => void;
  onSaved: (client: CrmClientRow) => void;
}

export default function ClientFormModal({
  open,
  initial,
  onClose,
  onSaved,
}: ClientFormModalProps) {
  const isEdit = Boolean(initial?.id);
  const [name, setName] = useState(initial?.name ?? "");
  const [company, setCompany] = useState(initial?.company ?? "");
  const [rut, setRut] = useState(initial?.rut ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [comuna, setComuna] = useState(initial?.comuna ?? "");
  const [clientType, setClientType] = useState<ClientType>(
    initial?.clientType ?? "particular"
  );
  const [source, setSource] = useState<LeadSource>(initial?.source ?? "web");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("El nombre del cliente es obligatorio.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const url = isEdit
        ? `/api/crm/clients/${initial!.id}`
        : "/api/crm/clients";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          company: company.trim(),
          rut: rut.trim(),
          phone: phone.trim(),
          email: email.trim(),
          comuna: comuna.trim(),
          clientType,
          source,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo guardar el cliente.");
        return;
      }
      onSaved(data.client);
      onClose();
    } catch {
      setError("Error de red al guardar el cliente.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "min-h-11 w-full rounded-xl border border-brand-charcoal/20 bg-white px-3.5 text-sm text-brand-charcoal placeholder:text-brand-charcoal/40 focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30";

  return (
    <ModalShell
      open={open}
      title={isEdit ? "Editar cliente" : "Nuevo cliente"}
      subtitle="Información de contacto y origen comercial"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80 sm:col-span-2">
            Nombre completo / Novios *
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Camila Rojas"
              required
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Teléfono / WhatsApp
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+56 9 1234 5678"
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Correo electrónico
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="cliente@correo.cl"
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Empresa / Razón Social
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Opcional"
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            RUT
            <input
              type="text"
              value={rut}
              onChange={(e) => setRut(e.target.value)}
              placeholder="Ej: 76.123.456-7"
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Tipo de cliente
            <select
              value={clientType}
              onChange={(e) => setClientType(e.target.value as ClientType)}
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
            Origen / Canal
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as LeadSource)}
              className={inputClass}
            >
              {LEAD_SOURCES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80 sm:col-span-2">
            Comuna
            <input
              type="text"
              value={comuna}
              onChange={(e) => setComuna(e.target.value)}
              placeholder="Ej: Concepción, San Pedro de la Paz, Yumbel"
              className={inputClass}
            />
          </label>

          <label className="space-y-1 text-xs font-semibold text-brand-charcoal/80 sm:col-span-2">
            Notas
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferencias de contacto, restricciones, observaciones..."
              className="w-full rounded-xl border border-brand-charcoal/20 bg-white px-3.5 py-2.5 text-sm text-brand-charcoal placeholder:text-brand-charcoal/40 focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30"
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
            {saving ? "Guardando..." : isEdit ? "Guardar cambios" : "Crear cliente"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
