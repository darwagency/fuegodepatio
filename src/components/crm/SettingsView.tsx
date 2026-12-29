"use client";

import React, { useCallback, useEffect, useState } from "react";
import { USER_ROLES, formatRelativeDateTimeEs, type UserRole } from "@/lib/crm/constants";
import { ModalShell } from "./CrmBadges";
import { IconDatabase, IconPlus, IconRefresh } from "./CrmIcons";
import type { SessionUserSummary } from "./CrmShell";
import type { CrmUser } from "./types";

interface HealthPayload {
  ok: boolean;
  provider?: string;
  database?: string;
  pgVersion?: string;
  serverTime?: string;
  latencyMs?: number;
  counts?: {
    clients: number;
    deals: number;
    quotes: number;
    payments: number;
    activities: number;
    users: number;
  };
  error?: string;
}

export default function SettingsView({ user }: { user: SessionUserSummary }) {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [users, setUsers] = useState<CrmUser[]>([]);
  const [loadingHealth, setLoadingHealth] = useState(true);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwStatus, setPwStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  // Create user modal
  const [newUserOpen, setNewUserOpen] = useState(false);
  const [uUsername, setUUsername] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uFullName, setUFullName] = useState("");
  const [uRole, setURole] = useState<UserRole>("comercial");
  const [uPassword, setUPassword] = useState("");
  const [uError, setUError] = useState("");
  const [uSaving, setUSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoadingHealth(true);
    try {
      const [hRes, uRes] = await Promise.all([
        fetch("/api/crm/health", { cache: "no-store" }),
        fetch("/api/crm/users", { cache: "no-store" }),
      ]);
      setHealth(await hRes.json());
      if (uRes.ok) {
        const j = await uRes.json();
        setUsers(j.users || []);
      }
    } finally {
      setLoadingHealth(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadAll(), 0);
    return () => window.clearTimeout(t);
  }, [loadAll]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    setPwStatus(null);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPwStatus({ ok: false, msg: json.error || "No se pudo cambiar la clave." });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setPwStatus({ ok: true, msg: "Contraseña actualizada correctamente." });
    } finally {
      setPwBusy(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUSaving(true);
    setUError("");
    try {
      const res = await fetch("/api/crm/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: uUsername,
          email: uEmail,
          fullName: uFullName,
          role: uRole,
          password: uPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setUError(json.error || "No se pudo crear el usuario.");
        return;
      }
      setNewUserOpen(false);
      setUUsername("");
      setUEmail("");
      setUFullName("");
      setUPassword("");
      await loadAll();
    } finally {
      setUSaving(false);
    }
  };

  const handleToggleActive = async (target: CrmUser) => {
    const res = await fetch(`/api/crm/users/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !target.isActive }),
    });
    if (res.ok) await loadAll();
  };

  const inputClass =
    "min-h-11 w-full rounded-xl border border-brand-charcoal/20 bg-white px-3.5 text-sm text-brand-charcoal focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/30";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-ochre">
          Sistema y Seguridad
        </p>
        <h1 className="crm-display mt-1 text-2xl font-bold text-brand-charcoal sm:text-3xl">
          Configuración
        </h1>
        <p className="mt-1 text-sm text-brand-charcoal/70">
          Estado de la base de datos Neon Postgres, tu cuenta y gestión del equipo.
        </p>
      </div>

      {/* Neon Postgres Status */}
      <section className="rounded-2xl border border-brand-gold/35 bg-brand-charcoal p-5 text-brand-cream shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-brand-gold/20 text-brand-gold">
              <IconDatabase className="size-5" />
            </div>
            <div>
              <h2 className="crm-heading font-bold text-white">
                {health?.provider || "Neon Postgres"}
              </h2>
              <p className="text-xs text-brand-cream/70">
                {loadingHealth
                  ? "Verificando conexión..."
                  : health?.ok
                  ? `Conectado · ${health.database} · ${health.latencyMs} ms`
                  : health?.error || "Sin conexión"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-brand-cream/20 bg-white/10 px-3 text-xs font-bold text-brand-cream hover:bg-white/15"
          >
            <IconRefresh className="size-3.5" />
            <span>Probar conexión</span>
          </button>
        </div>

        {health?.ok && health.counts && (
          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {[
              { label: "Clientes", value: health.counts.clients },
              { label: "Eventos", value: health.counts.deals },
              { label: "Cotizaciones", value: health.counts.quotes },
              { label: "Pagos", value: health.counts.payments },
              { label: "Actividades", value: health.counts.activities },
              { label: "Usuarios", value: health.counts.users },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-white/8 px-3 py-2.5 text-center"
              >
                <p className="crm-tabular text-lg font-extrabold text-brand-gold">
                  {item.value}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-cream/70">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        )}
        {health?.pgVersion && (
          <p className="mt-3 text-[11px] text-brand-cream/55">
            Motor: {health.pgVersion}
          </p>
        )}
      </section>

      {/* Profile & Password */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
        <h2 className="crm-heading font-bold text-brand-charcoal">
          Mi Cuenta y Contraseña
        </h2>
        <p className="mt-0.5 text-xs text-brand-charcoal/65">
          Sesión actual: <strong>{user.fullName}</strong> ({user.username} · {user.email})
        </p>

        <form onSubmit={handlePasswordChange} className="mt-4 max-w-md space-y-3">
          {pwStatus && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                pwStatus.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-900"
              }`}
            >
              {pwStatus.msg}
            </div>
          )}
          <label className="block space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Contraseña actual
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className={inputClass}
            />
          </label>
          <label className="block space-y-1 text-xs font-semibold text-brand-charcoal/80">
            Nueva contraseña (mín. 8 caracteres)
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
              className={inputClass}
            />
          </label>
          <button
            type="submit"
            disabled={pwBusy}
            className="min-h-10 rounded-xl bg-brand-charcoal px-5 text-xs font-bold text-brand-cream hover:bg-brand-charcoal/90 disabled:opacity-60"
          >
            {pwBusy ? "Actualizando..." : "Actualizar contraseña"}
          </button>
        </form>
      </section>

      {/* Team Management */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="crm-heading font-bold text-brand-charcoal">
              Equipo con Acceso al CRM
            </h2>
            <p className="text-xs text-brand-charcoal/65">
              Cuentas internas habilitadas para operar pipeline y cotizador.
            </p>
          </div>
          {user.role === "admin" && (
            <button
              type="button"
              onClick={() => setNewUserOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-brand-gold px-3.5 text-xs font-bold text-brand-charcoal"
            >
              <IconPlus className="size-4" />
              <span>Nuevo Usuario</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-brand-charcoal/10 text-[11px] font-bold uppercase tracking-wider text-brand-charcoal/60">
              <tr>
                <th className="py-2.5 pr-4">Nombre</th>
                <th className="py-2.5 pr-4">Usuario / Correo</th>
                <th className="py-2.5 pr-4">Rol</th>
                <th className="py-2.5 pr-4">Último ingreso</th>
                <th className="py-2.5 text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-charcoal/8">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-bold text-brand-charcoal">
                    {u.fullName}
                  </td>
                  <td className="py-3 pr-4 text-brand-charcoal/75">
                    <p>{u.username}</p>
                    <p className="text-[11px] text-brand-charcoal/55">{u.email}</p>
                  </td>
                  <td className="py-3 pr-4 capitalize text-brand-charcoal/80">
                    {u.role}
                  </td>
                  <td className="py-3 pr-4 text-brand-charcoal/65">
                    {u.lastLoginAt ? formatRelativeDateTimeEs(u.lastLoginAt) : "Nunca"}
                  </td>
                  <td className="py-3 text-right">
                    {user.role === "admin" && u.id !== user.id ? (
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(u)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          u.isActive
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-red-100 text-red-900"
                        }`}
                      >
                        {u.isActive ? "Activo" : "Inactivo"}
                      </button>
                    ) : (
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          u.isActive
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-red-100 text-red-900"
                        }`}
                      >
                        {u.isActive ? "Activo" : "Inactivo"}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {newUserOpen && (
        <ModalShell
          open={newUserOpen}
          title="Nuevo usuario del CRM"
          onClose={() => setNewUserOpen(false)}
        >
          <form onSubmit={handleCreateUser} className="space-y-3.5">
            {uError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                {uError}
              </div>
            )}
            <label className="block space-y-1 text-xs font-semibold text-brand-charcoal/80">
              Nombre completo *
              <input
                type="text"
                value={uFullName}
                onChange={(e) => setUFullName(e.target.value)}
                required
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-brand-charcoal/80">
              Usuario (sin espacios) *
              <input
                type="text"
                value={uUsername}
                onChange={(e) => setUUsername(e.target.value)}
                required
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-brand-charcoal/80">
              Correo *
              <input
                type="email"
                value={uEmail}
                onChange={(e) => setUEmail(e.target.value)}
                required
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-brand-charcoal/80">
              Rol
              <select
                value={uRole}
                onChange={(e) => setURole(e.target.value as UserRole)}
                className={inputClass}
              >
                {USER_ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs font-semibold text-brand-charcoal/80">
              Contraseña inicial (mín. 8 caracteres) *
              <input
                type="password"
                value={uPassword}
                onChange={(e) => setUPassword(e.target.value)}
                minLength={8}
                required
                className={inputClass}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewUserOpen(false)}
                className="min-h-10 rounded-xl border border-brand-charcoal/20 px-4 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={uSaving}
                className="min-h-10 rounded-xl bg-brand-gold px-5 text-xs font-bold text-brand-charcoal"
              >
                {uSaving ? "Creando..." : "Crear usuario"}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
}
