"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  IconCalculator,
  IconCalendar,
  IconDashboard,
  IconExternalLink,
  IconFileText,
  IconKanban,
  IconLogout,
  IconMenu,
  IconSettings,
  IconUsers,
  IconWallet,
  IconX,
} from "./CrmIcons";
import type { UserRole } from "@/lib/crm/constants";

export interface SessionUserSummary {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
}

const NAV_ITEMS = [
  { href: "/crm", label: "Resumen", icon: IconDashboard, exact: true },
  { href: "/crm/pipeline", label: "Pipeline", icon: IconKanban },
  { href: "/crm/calendario", label: "Calendario", icon: IconCalendar },
  { href: "/crm/clientes", label: "Clientes", icon: IconUsers },
  { href: "/crm/cotizador", label: "Cotizador", icon: IconCalculator },
  { href: "/crm/cotizaciones", label: "Cotizaciones", icon: IconFileText },
  { href: "/crm/pagos", label: "Pagos", icon: IconWallet },
  { href: "/crm/configuracion", label: "Configuración", icon: IconSettings },
];

const MOBILE_BOTTOM_ITEMS = [
  { href: "/crm", label: "Resumen", icon: IconDashboard, exact: true },
  { href: "/crm/pipeline", label: "Pipeline", icon: IconKanban },
  { href: "/crm/cotizador", label: "Cotizar", icon: IconCalculator },
  { href: "/crm/calendario", label: "Agenda", icon: IconCalendar },
  { href: "/crm/clientes", label: "Clientes", icon: IconUsers },
];

function isRouteActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href;
  if (href === "/crm/pipeline" && pathname.startsWith("/crm/eventos/")) {
    return true;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function CrmShell({
  user,
  children,
}: {
  user: SessionUserSummary;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isCotizadorRoute = pathname.startsWith("/crm/cotizador");

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/crm/login");
      router.refresh();
    }
  };

  return (
    <div className="crm-app flex min-h-[100svh] bg-brand-cream text-brand-charcoal">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col lg:bg-brand-charcoal lg:text-brand-cream lg:shadow-xl">
        <div className="flex items-center gap-3 border-b border-brand-cream/10 px-5 py-5">
          <Image
            src="/brand/isotipo-fogata.png"
            alt="Fuego de Patio"
            width={40}
            height={40}
            className="size-10 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="crm-display truncate text-lg font-bold leading-tight text-brand-cream">
              Fuego de Patio
            </p>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-gold">
              CRM Comercial
            </p>
          </div>
        </div>

        <nav
          aria-label="Navegación CRM"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition ${
                  active
                    ? "bg-brand-gold text-brand-charcoal shadow-sm"
                    : "text-brand-cream/75 hover:bg-white/8 hover:text-brand-cream"
                }`}
              >
                <Icon
                  className={`size-4.5 shrink-0 ${
                    active ? "text-brand-charcoal" : "text-brand-gold"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-brand-cream/10 p-4">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-10 items-center justify-between rounded-xl border border-brand-cream/15 bg-white/5 px-3 text-xs font-semibold text-brand-cream/85 transition hover:bg-white/10 hover:text-brand-gold"
          >
            <span>Ver web pública</span>
            <IconExternalLink className="size-3.5" />
          </Link>

          <div className="flex items-center justify-between gap-2 rounded-xl bg-black/20 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-brand-cream">
                {user.fullName}
              </p>
              <p className="truncate text-[10px] uppercase tracking-wider text-brand-gold">
                {user.role}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-brand-cream/70 transition hover:bg-white/10 hover:text-brand-gold disabled:opacity-50"
            >
              <IconLogout className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Mobile Header (hidden inside Cotizador because Cotizador has its own sticky top bar) */}
        {!isCotizadorRoute && (
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-brand-cream/10 bg-brand-charcoal px-4 py-3 text-brand-cream shadow-sm lg:hidden">
            <Link href="/crm" className="flex min-w-0 items-center gap-2.5">
              <Image
                src="/brand/isotipo-fogata.png"
                alt="Fuego de Patio"
                width={32}
                height={32}
                className="size-8 shrink-0 object-contain"
              />
              <div className="min-w-0">
                <p className="crm-display truncate text-base font-bold leading-tight">
                  Fuego de Patio
                </p>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-brand-gold">
                  CRM Comercial
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú CRM"
              className="inline-flex size-10 items-center justify-center rounded-xl border border-brand-cream/15 bg-white/5 text-brand-cream"
            >
              <IconMenu className="size-5" />
            </button>
          </header>
        )}

        {/* Mobile Floating Drawer Trigger on Cotizador? Add compact pill link back to CRM menu via Cotizador sync bar instead */}
        <main
          className={
            isCotizadorRoute
              ? "flex-1 min-w-0"
              : "flex-1 min-w-0 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-10"
          }
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (hidden on /crm/cotizador to avoid colliding with Cotizador's bottom bar) */}
      {!isCotizadorRoute && (
        <nav
          aria-label="Acceso rápido móvil"
          className="crm-safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-brand-gold/25 bg-brand-charcoal text-brand-cream shadow-[0_-6px_24px_rgba(45,32,23,0.22)] lg:hidden"
        >
          {MOBILE_BOTTOM_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-bold transition ${
                  active ? "text-brand-gold" : "text-brand-cream/70"
                }`}
              >
                <Icon className="size-4.5" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menú CRM"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-brand-charcoal text-brand-cream shadow-2xl">
            <div className="flex items-center justify-between border-b border-brand-cream/10 px-4 py-4">
              <div className="flex items-center gap-2.5">
                <Image
                  src="/brand/isotipo-fogata.png"
                  alt="Fuego de Patio"
                  width={32}
                  height={32}
                  className="size-8 object-contain"
                />
                <span className="crm-display text-base font-bold">
                  CRM Fuego de Patio
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Cerrar menú"
                className="inline-flex size-9 items-center justify-center rounded-xl text-brand-cream/70 hover:bg-white/10"
              >
                <IconX className="size-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(pathname, item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition ${
                      active
                        ? "bg-brand-gold text-brand-charcoal"
                        : "text-brand-cream/80 hover:bg-white/8"
                    }`}
                  >
                    <Icon
                      className={`size-4.5 ${
                        active ? "text-brand-charcoal" : "text-brand-gold"
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-2.5 border-t border-brand-cream/10 p-4">
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-10 items-center justify-between rounded-xl border border-brand-cream/15 px-3 text-xs font-semibold text-brand-cream/85"
              >
                <span>Ver web pública</span>
                <IconExternalLink className="size-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 text-xs font-bold text-brand-cream hover:bg-white/15"
              >
                <IconLogout className="size-4 text-brand-gold" />
                <span>Cerrar sesión ({user.username})</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
