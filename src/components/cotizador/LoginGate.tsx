"use client";

import React, { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { IconEye, IconEyeOff, IconLock } from "./Icons";

const AUTH_KEY = "fdp_cotizador_auth_v1";
const authListeners = new Set<() => void>();

function notifyAuthChange() {
  authListeners.forEach((cb) => cb());
}

function subscribeAuth(callback: () => void) {
  authListeners.add(callback);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === AUTH_KEY || e.key === null) callback();
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    authListeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getAuthSnapshot(): "loading" | "authed" | "anon" {
  try {
    const savedLocal = window.localStorage.getItem(AUTH_KEY);
    const savedSession = window.sessionStorage.getItem(AUTH_KEY);
    return savedLocal === "ok" || savedSession === "ok" ? "authed" : "anon";
  } catch {
    return "anon";
  }
}

function getAuthServerSnapshot(): "loading" | "authed" | "anon" {
  return "loading";
}

interface LoginGateProps {
  children: (props: { logout: () => void }) => React.ReactNode;
}

export default function LoginGate({ children }: LoginGateProps) {
  const authState = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() === "123" && password.trim() === "123") {
      setError("");
      try {
        if (remember) {
          window.localStorage.setItem(AUTH_KEY, "ok");
          window.sessionStorage.removeItem(AUTH_KEY);
        } else {
          window.sessionStorage.setItem(AUTH_KEY, "ok");
          window.localStorage.removeItem(AUTH_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      notifyAuthChange();
      return;
    }

    setError("Usuario o clave incorrectos. Para el modo prueba usa 123 / 123.");
  };

  const logout = () => {
    setUsername("");
    setPassword("");
    setError("");
    try {
      window.localStorage.removeItem(AUTH_KEY);
      window.sessionStorage.removeItem(AUTH_KEY);
    } catch {
      // Ignore storage errors
    }
    notifyAuthChange();
  };

  if (authState === "loading") {
    return (
      <div className="cotizador-app flex min-h-[100svh] items-center justify-center bg-brand-charcoal px-4">
        <div className="flex items-center gap-3 text-brand-cream/80">
          <div className="size-6 animate-spin rounded-full border-2 border-brand-gold border-t-transparent" />
          <span className="text-sm font-medium">Cargando cotizador...</span>
        </div>
      </div>
    );
  }

  if (authState === "authed") {
    return <>{children({ logout })}</>;
  }

  return (
    <div className="cotizador-app flex min-h-[100svh] flex-col items-center justify-center bg-brand-cream px-4 py-10">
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
            Acceso Interno · Modo Prueba
          </p>
          <h1 className="ctz-display mt-2 text-2xl font-bold text-brand-cream sm:text-3xl">
            Cotizador Fuego de Patio
          </h1>
          <p className="mt-2 text-sm text-brand-cream/75">
            Herramienta preliminar para armar presupuestos en tiempo real, exportar PDF y respaldar en JSON.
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
              htmlFor="ctz-login-user"
              className="block text-xs font-bold uppercase tracking-wider text-brand-charcoal/80"
            >
              Usuario
            </label>
            <input
              id="ctz-login-user"
              name="username"
              type="text"
              inputMode="numeric"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej: 123"
              className="min-h-12 w-full rounded-xl border border-brand-charcoal/20 bg-brand-cream/35 px-4 text-brand-charcoal placeholder:text-brand-charcoal/40 focus:border-brand-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ctz-login-pass"
              className="block text-xs font-bold uppercase tracking-wider text-brand-charcoal/80"
            >
              Clave
            </label>
            <div className="relative">
              <input
                id="ctz-login-pass"
                name="password"
                type={showPassword ? "text" : "password"}
                inputMode="numeric"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ej: 123"
                className="min-h-12 w-full rounded-xl border border-brand-charcoal/20 bg-brand-cream/35 px-4 pr-12 text-brand-charcoal placeholder:text-brand-charcoal/40 focus:border-brand-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-gold/40"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ocultar clave" : "Mostrar clave"}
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
            <span>Mantener sesión abierta en este dispositivo</span>
          </label>

          <button
            id="ctz-login-submit"
            type="submit"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-gold px-5 text-sm font-bold text-brand-charcoal shadow-sm transition-all hover:brightness-95 active:scale-[0.99]"
          >
            <IconLock className="size-4" />
            <span>Ingresar al cotizador</span>
          </button>

          <p className="text-center text-xs text-brand-charcoal/55">
            Sin base de datos: los cambios se guardan localmente en tu navegador y puedes exportar/cargar JSON.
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
