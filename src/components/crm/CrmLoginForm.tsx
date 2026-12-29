"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { IconEye, IconEyeOff, IconLock } from "@/components/cotizador/Icons";

export default function CrmLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError("Ingresa tu usuario o correo y tu contraseña.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          remember,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Credenciales incorrectas.");
        return;
      }

      const rawNext = searchParams.get("next") || "/crm";
      const safeNext =
        rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/crm";
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="crm-app flex min-h-[100svh] flex-col items-center justify-center bg-brand-cream px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-brand-charcoal/10 bg-white shadow-[0_24px_60px_rgba(45,32,23,0.14)]">
        <div className="bg-brand-charcoal px-6 py-8 text-center text-brand-cream sm:px-8">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl border border-brand-gold/30 bg-brand-charcoal/80 p-2 shadow-inner">
            <Image
              src="/brand/isotipo-fogata.png"
              alt="Fuego de Patio"
              width={64}
              height={64}
              className="size-12 object-contain"
              priority
            />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-gold">
            Acceso Interno · Equipo
          </p>
          <h1 className="crm-display mt-2 text-2xl font-bold text-brand-cream sm:text-3xl">
            CRM Fuego de Patio
          </h1>
          <p className="mt-2 text-sm text-brand-cream/75">
            Gestiona leads, eventos, clientes, pagos y cotizaciones sincronizadas en la nube.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-7 sm:px-8" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="crm-login-id"
              className="block text-xs font-bold uppercase tracking-wider text-brand-charcoal/80"
            >
              Usuario o correo
            </label>
            <input
              id="crm-login-id"
              name="identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Ej: admin o correo@fuegodepatio.cl"
              className="min-h-12 w-full rounded-xl border border-brand-charcoal/20 bg-brand-cream/35 px-4 text-brand-charcoal placeholder:text-brand-charcoal/40 focus:border-brand-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="crm-login-pass"
              className="block text-xs font-bold uppercase tracking-wider text-brand-charcoal/80"
            >
              Contraseña
            </label>
            <div className="relative">
              <input
                id="crm-login-pass"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tu contraseña"
                className="min-h-12 w-full rounded-xl border border-brand-charcoal/20 bg-brand-cream/35 px-4 pr-12 text-brand-charcoal placeholder:text-brand-charcoal/40 focus:border-brand-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-brand-charcoal/60 transition-colors hover:bg-brand-charcoal/5 hover:text-brand-charcoal"
              >
                {showPassword ? <IconEyeOff className="size-5" /> : <IconEye className="size-5" />}
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 text-sm text-brand-charcoal/80">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="size-4 rounded border-brand-charcoal/30 accent-brand-gold"
            />
            <span>Mantener sesión abierta por 30 días</span>
          </label>

          <button
            id="crm-login-submit"
            type="submit"
            disabled={loading}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-gold px-5 text-sm font-bold text-brand-charcoal shadow-sm transition-all hover:brightness-95 active:scale-[0.99] disabled:opacity-60"
          >
            <IconLock className="size-4" />
            <span>{loading ? "Ingresando..." : "Ingresar al CRM"}</span>
          </button>

          <p className="text-center text-xs text-brand-charcoal/55">
            Datos respaldados de forma segura en Neon Postgres.
          </p>
        </form>
      </div>

      <Link
        href="/"
        className="mt-6 text-xs font-semibold text-brand-charcoal/70 underline-offset-4 transition-colors hover:text-brand-charcoal hover:underline"
      >
        ← Volver a la web pública
      </Link>
    </div>
  );
}
