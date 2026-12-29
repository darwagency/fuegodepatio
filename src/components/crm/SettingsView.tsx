"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CRM_MODULE_DEFINITIONS,
  DEFAULT_ENABLED_MODULES,
  USER_ROLES,
  formatRelativeDateTimeEs,
  type CrmModuleKey,
  type EnabledModules,
  type UserRole,
} from "@/lib/crm/constants";
import { DemoBadge, ModalShell } from "./CrmBadges";
import { IconDatabase, IconPlus, IconRefresh, IconTrash } from "./CrmIcons";
import type { SessionUserSummary } from "./CrmShell";
import type { CrmUser, HealthSnapshot } from "./types";

export default function SettingsView({
  user,
  initialHealth,
  initialUsers,
  initialModules,
}: {
  user: SessionUserSummary;
  initialHealth?: HealthSnapshot | null;
  initialUsers?: CrmUser[];
  initialModules?: EnabledModules;
}) {
  const router = useRouter();
  const [health, setHealth] = useState<HealthSnapshot | null>(
    initialHealth ?? null
  );
  const [users, setUsers] = useState<CrmUser[]>(initialUsers ?? []);
  const [modules, setModules] = useState<EnabledModules>(
    initialModules ?? DEFAULT_ENABLED_MODULES
  );
  const [loadingHealth, setLoadingHealth] = useState(!initialHealth);
  const [savingModule, setSavingModule] = useState<CrmModuleKey | null>(null);
  const [moduleMsg, setModuleMsg] = useState<{ ok: boolean; msg: string } | null>(
    null
  );
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoMsg, setDemoMsg] = useState<{ ok: boolean; msg: string } | null>(
    null
  );

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwStatus, setPwStatus] = useState<{ ok: boolean; msg: string } | null>(
    null
  );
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
      const [hRes, uRes, sRes] = await Promise.all([
        fetch("/api/crm/health", { cache: "no-store" }),
        fetch("/api/crm/users", { cache: "no-store" }),
        fetch("/api/crm/settings", { cache: "no-store" }),
      ]);
      setHealth(await hRes.json());
      if (uRes.ok) {
        const j = await uRes.json();
        setUsers(j.users || []);
      }
      if (sRes.ok) {
        const sj = await sRes.json();
        if (sj.enabledModules) setModules(sj.enabledModules);
      }
    } finally {
      setLoadingHealth(false);
    }
  }, []);

  useEffect(() => {
    if (initialHealth && initialUsers && initialModules) return;
    const t = window.setTimeout(() => void loadAll(), 0);
    return () => window.clearTimeout(t);
  }, [initialHealth, initialModules, initialUsers, loadAll]);

  const handleToggleModule = async (key: CrmModuleKey) => {
    if (user.role !== "admin" || savingModule) return;
    const next: EnabledModules = { ...modules, [key]: !modules[key] };
    setModules(next);
    setSavingModule(key);
    setModuleMsg(null);
    try {
      const res = await fetch("/api/crm/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabledModules: next }),
      });
      const json = await res.json();
      if (!res.ok) {
        setModules(modules);
        setModuleMsg({
          ok: false,
          msg: json.error || "No se pudo guardar el módulo.",
        });
        return;
      }
      setModules(json.enabledModules);
      setModuleMsg({
        ok: true,
        msg: "Menú actualizado correctamente.",
      });
      router.refresh();
    } catch {
      setModules(modules);
      setModuleMsg({ ok: false, msg: "Error de red al guardar módulos." });
    } finally {
      setSavingModule(null);
    }
  };

  const handleSeedDemo = async () => {
    setDemoBusy(true);
    setDemoMsg(null);
    try {
      const res = await fetch("/api/crm/demo", { method: "POST" });
      if (!res.ok) {
        setDemoMsg({ ok: false, msg: "No se pudo cargar el ejemplo de prueba." });
        return;
      }
      setDemoMsg({
        ok: true,
        msg: "Evento de ejemplo cargado con todos los campos del CRM y cotizador.",
      });
      await loadAll();
      router.refresh();
    } finally {
      setDemoBusy(false);
    }
  };

  const handleClearDemo = async () => {
    setDemoBusy(true);
    setDemoMsg(null);
    try {
      const res = await fetch("/api/crm/demo", { method: "DELETE" });
      if (!res.ok) {
        setDemoMsg({
          ok: false,
          msg: "No se pudieron eliminar los datos de prueba.",
        });
        return;
      }
      setDemoMsg({
        ok: true,
        msg: "Datos de prueba eliminados. Tus registros reales siguen intactos.",
      });
      await loadAll();
      router.refresh();
    } finally {
      setDemoBusy(false);
    }
  };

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
        setPwStatus({
          ok: false,
          msg: json.error || "No se pudo cambiar la clave.",
        });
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

  const demoCount = health?.counts?.demoRecords ?? 0;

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
          Estado de la base de datos Neon Postgres, módulos visibles, datos de prueba y equipo.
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
            <IconRefresh className={`size-3.5 ${loadingHealth ? "animate-spin" : ""}`} />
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

      {/* Gestión de Módulos */}
      <section className="rounded-2xl border border-brand-charcoal/10 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="crm-heading font-bold text-brand-charcoal">
              Gestión de Módulos de la Intranet
            </h2>
            <p className="mt-0.5 text-xs text-brand-charcoal/65">
              Activa o desactiva secciones en el menú lateral y móvil para simplificar la operación. <strong>Resumen</strong> y <strong>Configuración</strong> permanecen siempre visibles.
            </p>
          </div>
          {user.role !== "admin" && (
            <span className="rounded-full bg-brand-cream px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-charcoal/70">
              Solo admin edita
            </span>
          )}
        </div>

        {moduleMsg && (
          <div
            role="status"
            className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              moduleMsg.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-900"
            }`}
          >
            {moduleMsg.msg}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CRM_MODULE_DEFINITIONS.map((mod) => {
            const enabled = modules[mod.key] !== false;
            const disabled = user.role !== "admin" || savingModule === mod.key;
            return (
              <div
                key={mod.key}
                className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition ${
                  enabled
                    ? "border-brand-charcoal/15 bg-brand-cream/25"
                    : "border-brand-charcoal/8 bg-stone-50 opacity-75"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-brand-charcoal">
                    {mod.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-brand-charcoal/65">
                    {mod.description}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`Alternar módulo ${mod.label}`}
                  disabled={disabled}
                  onClick={() => void handleToggleModule(mod.key)}
                  className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    enabled ? "bg-emerald-600" : "bg-stone-300"
                  }`}
                >
                  <span
                    className={`inline-block size-4.5 rounded-full bg-white shadow transition-transform ${
                      enabled ? "translate-x-5.5" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Datos de Prueba (Modo Aprendizaje) */}
      <section className="rounded-2xl border border-amber-300/70 bg-amber-50/60 p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DemoBadge />
              <h2 className="crm-heading font-bold text-amber-950">
                Datos de Prueba (Modo Aprendizaje)
              </h2>
            </div>
            <p className="mt-1 text-xs text-amber-950/80">
              {demoCount > 0
                ? `Actualmente hay ${demoCount} registro(s) DEMO activos (1 evento completo con cotización, 3 cuotas y 4 actividades).`
                : "La intranet no tiene registros DEMO cargados en este momento."}{" "}
              Eliminar los datos de prueba <strong>nunca borra leads ni eventos reales.</strong>
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {demoCount > 0 ? (
              <button
                type="button"
                disabled={demoBusy}
                onClick={() => void handleClearDemo()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-900 px-4 text-xs font-bold text-amber-50 hover:bg-amber-950 disabled:opacity-60"
              >
                <IconTrash className="size-3.5" />
                <span>{demoBusy ? "Eliminando..." : "Eliminar datos de prueba"}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={demoBusy}
                onClick={() => void handleSeedDemo()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-charcoal px-4 text-xs font-bold text-brand-gold hover:bg-brand-charcoal/90 disabled:opacity-60"
              >
                <IconPlus className="size-3.5" />
                <span>{demoBusy ? "Cargando..." : "Cargar ejemplo de prueba"}</span>
              </button>
            )}
          </div>
        </div>
        {demoMsg && (
          <div
            role="status"
            className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              demoMsg.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-900"
            }`}
          >
            {demoMsg.msg}
          </div>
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
