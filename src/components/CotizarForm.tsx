"use client";

import { useCallback, useEffect, useState } from "react";
import Button from "./Button";

type GastronomiaKey = "buffet" | "piqueo" | "coctel" | "barra" | "cordero";
type AdicionalKey =
  | "produccion"
  | "carpas"
  | "generadores"
  | "iluminacion"
  | "estufas"
  | "animacion"
  | "mobiliario";

interface FormState {
  nombre: string;
  telefono: string;
  fecha: string;
  comuna: string;
  tipoEvento: string;
  otroTipoEvento: string;
  espacioTrabajo: string;
  otroEspacioTrabajo: string;
  invitados: string;
  gastronomia: Record<GastronomiaKey, boolean>;
  adicionales: Record<AdicionalKey, boolean>;
}

const gastronomiaLabels: Record<GastronomiaKey, string> = {
  buffet: "Buffet del Asador",
  piqueo: "Piqueo Parrilla",
  coctel: "Cóctel Extendido",
  barra: "Servicio de Barra",
  cordero: "Cordero al palo",
};

const adicionalLabels: Record<AdicionalKey, string> = {
  produccion: "Producción Integral",
  carpas: "Carpas",
  generadores: "Generadores",
  iluminacion: "Iluminación",
  estufas: "Estufas",
  animacion: "Animación",
  mobiliario: "Mobiliario",
};

const espacioOptions = [
  "Parcela / Aire libre",
  "Quincho",
  "Salón / Centro de eventos",
  "Domicilio particular / Patio",
  "Otro",
] as const;

const initialState: FormState = {
  nombre: "",
  telefono: "",
  fecha: "",
  comuna: "",
  tipoEvento: "",
  otroTipoEvento: "",
  espacioTrabajo: "",
  otroEspacioTrabajo: "",
  invitados: "",
  gastronomia: {
    buffet: false,
    piqueo: false,
    coctel: false,
    barra: false,
    cordero: false,
  },
  adicionales: {
    produccion: false,
    carpas: false,
    generadores: false,
    iluminacion: false,
    estufas: false,
    animacion: false,
    mobiliario: false,
  },
};

function formatFechaEs(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || "Por confirmar";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return dateStr;
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

interface CotizarFormProps {
  defaultServicio?: GastronomiaKey;
}

interface SubmittedLeadState {
  dealId: number | null;
  nombre: string;
  tipoEvento: string;
  fecha: string;
  comuna: string;
  invitados: string;
  whatsappUrl: string;
}

function buildWhatsAppMessage(formData: FormState): {
  tipoEventoFinal: string;
  espacioFinal: string;
  gastronomia: string[];
  adicionales: string[];
  whatsappUrl: string;
} {
  const nombre = formData.nombre.trim();
  const telefono = formData.telefono.trim();
  const comuna = formData.comuna.trim();
  const invitados = formData.invitados.trim();
  const tipoEventoFinal =
    formData.tipoEvento === "Otro" && formData.otroTipoEvento.trim()
      ? `Otro (${formData.otroTipoEvento.trim()})`
      : formData.tipoEvento;
  const espacioFinal =
    formData.espacioTrabajo === "Otro" && formData.otroEspacioTrabajo.trim()
      ? `Otro (${formData.otroEspacioTrabajo.trim()})`
      : formData.espacioTrabajo;

  const gastronomia = (Object.keys(formData.gastronomia) as GastronomiaKey[])
    .filter((key) => formData.gastronomia[key])
    .map((key) => gastronomiaLabels[key]);
  const adicionales = (Object.keys(formData.adicionales) as AdicionalKey[])
    .filter((key) => formData.adicionales[key])
    .map((key) => adicionalLabels[key]);

  const blocks: string[] = [
    "¡Hola equipo de *Fuego de Patio*! 🔥",
    "Me gustaría solicitar una cotización para mi evento. Les comparto los detalles:",
    "",
    "👤 *Datos de contacto*",
    `• Nombre: ${nombre}`,
    `• Teléfono: ${telefono}`,
    "",
    "📅 *Detalles del evento*",
    `• Tipo de evento: ${tipoEventoFinal}`,
    `• Fecha: ${formatFechaEs(formData.fecha)}`,
    `• Comuna: ${comuna}`,
    `• Espacio donde se trabajará: ${espacioFinal}`,
    `• Invitados estimados: ${invitados} personas`,
  ];

  if (gastronomia.length > 0) {
    blocks.push(
      "",
      "🍖 *Propuesta gastronómica de interés*",
      ...gastronomia.map((item) => `• ${item}`)
    );
  }

  if (adicionales.length > 0) {
    blocks.push(
      "",
      "✨ *Servicios adicionales de interés*",
      ...adicionales.map((item) => `• ${item}`)
    );
  }

  blocks.push(
    "",
    "Quedo atento/a a su disponibilidad y propuesta. ¡Muchas gracias!"
  );

  const message = blocks.join("\n");
  return {
    tipoEventoFinal,
    espacioFinal,
    gastronomia,
    adicionales,
    whatsappUrl: `https://api.whatsapp.com/send?phone=56965252532&text=${encodeURIComponent(message)}`,
  };
}

export default function CotizarForm({ defaultServicio }: CotizarFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<{
    message: string;
    whatsappUrl: string;
  } | null>(null);
  const [submittedLead, setSubmittedLead] = useState<SubmittedLeadState | null>(
    null
  );
  const [formData, setFormData] = useState<FormState>(() => {
    if (!defaultServicio) return initialState;

    return {
      ...initialState,
      gastronomia: { ...initialState.gastronomia, [defaultServicio]: true },
    };
  });

  const handlePreselect = useCallback((event: Event) => {
    const detail = (event as CustomEvent<{ servicio?: string; tipo?: string }>).detail;

    setFormData((current) => {
      if (detail.servicio && detail.servicio in current.gastronomia) {
        return {
          ...current,
          gastronomia: {
            ...current.gastronomia,
            [detail.servicio]: true,
          },
        };
      }

      if (detail.servicio && detail.servicio in current.adicionales) {
        return {
          ...current,
          adicionales: {
            ...current.adicionales,
            [detail.servicio]: true,
          },
        };
      }

      if (detail.tipo) {
        return { ...current, tipoEvento: detail.tipo };
      }

      return current;
    });
  }, []);

  useEffect(() => {
    window.addEventListener("cotizar-preselect", handlePreselect);
    return () => window.removeEventListener("cotizar-preselect", handlePreselect);
  }, [handlePreselect]);

  const updateField = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
      ...(name === "tipoEvento" && value !== "Otro" ? { otroTipoEvento: "" } : {}),
      ...(name === "espacioTrabajo" && value !== "Otro" ? { otroEspacioTrabajo: "" } : {}),
    }));
  };

  const updateCheckbox = (
    group: "gastronomia" | "adicionales",
    key: GastronomiaKey | AdicionalKey,
    checked: boolean
  ) => {
    setFormData((current) => ({
      ...current,
      [group]: { ...current[group], [key]: checked },
    }));
  };

  const handleReset = () => {
    setSubmittedLead(null);
    setSubmitError(null);
    setFormData(
      defaultServicio
        ? {
            ...initialState,
            gastronomia: { ...initialState.gastronomia, [defaultServicio]: true },
          }
        : initialState
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nombre = formData.nombre.trim();
    const telefono = formData.telefono.trim();
    const comuna = formData.comuna.trim();
    const invitados = formData.invitados.trim();
    const { tipoEventoFinal, gastronomia, adicionales, whatsappUrl } =
      buildWhatsAppMessage(formData);

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/leads/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          telefono,
          fecha: formData.fecha,
          comuna,
          tipoEvento: formData.tipoEvento,
          otroTipoEvento: formData.otroTipoEvento.trim(),
          espacioTrabajo: formData.espacioTrabajo,
          otroEspacioTrabajo: formData.otroEspacioTrabajo.trim(),
          invitados: Number(invitados) || 50,
          gastronomia,
          adicionales,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        dealId?: number;
        error?: string;
      };

      if (!res.ok) {
        setSubmitError({
          message:
            data.error ||
            "No pudimos registrar tu solicitud en este momento. Puedes enviárnosla directamente por WhatsApp.",
          whatsappUrl,
        });
        return;
      }

      setSubmittedLead({
        dealId: typeof data.dealId === "number" ? data.dealId : null,
        nombre,
        tipoEvento: tipoEventoFinal || "Evento",
        fecha: formatFechaEs(formData.fecha),
        comuna: comuna || "Por confirmar",
        invitados: invitados || "50",
        whatsappUrl,
      });
    } catch {
      setSubmitError({
        message:
          "Hubo un problema de conexión al enviar tu solicitud. Puedes enviárnosla directamente por WhatsApp para no perder tu consulta.",
        whatsappUrl,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const controlClass =
    "min-h-11 w-full rounded-xl border border-brand-cream/20 bg-brand-cream/5 px-3.5 py-2 text-base text-brand-cream outline-none transition-colors placeholder:text-brand-cream/40 focus:border-brand-gold sm:text-sm";

  if (submittedLead) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="quote-form mx-auto w-full max-w-3xl space-y-6 rounded-[1.75rem] border border-brand-gold/35 bg-brand-charcoal p-6 text-brand-cream shadow-xl sm:p-8"
      >
        <div className="space-y-2.5 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-bold text-emerald-300">
            <span aria-hidden="true">✓</span>
            <span>
              Solicitud registrada
              {submittedLead.dealId ? ` · #FDP-${submittedLead.dealId}` : ""}
            </span>
          </div>

          <h3 className="font-display text-2xl font-bold text-brand-cream sm:text-3xl">
            ¡Recibimos tu solicitud!
          </h3>
          <p className="max-w-2xl text-sm leading-relaxed text-brand-cream/80">
            Tu consulta ya quedó guardada en nuestro sistema. Nuestro equipo
            revisará tu fecha y requerimientos para contactarte{" "}
            <strong className="text-brand-gold">
              a la brevedad o al siguiente día hábil
            </strong>
            .
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-brand-cream/10 bg-black/20 p-4 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-brand-gold/85">
              Nombre
            </dt>
            <dd className="mt-0.5 font-semibold text-brand-cream">
              {submittedLead.nombre}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-brand-gold/85">
              Evento
            </dt>
            <dd className="mt-0.5 font-semibold text-brand-cream">
              {submittedLead.tipoEvento}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-brand-gold/85">
              Fecha
            </dt>
            <dd className="mt-0.5 font-semibold text-brand-cream">
              {submittedLead.fecha}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-brand-gold/85">
              Comuna
            </dt>
            <dd className="mt-0.5 font-semibold text-brand-cream">
              {submittedLead.comuna}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-brand-gold/85">
              Invitados
            </dt>
            <dd className="mt-0.5 font-semibold text-brand-cream">
              {submittedLead.invitados} personas
            </dd>
          </div>
        </dl>

        <div className="space-y-3 rounded-2xl border border-emerald-400/30 bg-emerald-950/35 p-5">
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
              Paso 2 · Opcional
            </p>
            <p className="text-sm font-semibold text-brand-cream">
              ¿Quieres consultar más rápido o adelantar detalles ahora mismo?
            </p>
            <p className="text-xs text-brand-cream/70">
              Tu solicitud ya está registrada, pero si prefieres puedes abrir
              WhatsApp con el resumen listo para enviarlo al equipo.
            </p>
          </div>

          <a
            href={submittedLead.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-500 sm:w-auto"
          >
            Ir a WhatsApp con mi solicitud (Opcional)
          </a>
        </div>

        <div className="flex justify-center sm:justify-start">
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-semibold text-brand-cream/70 underline decoration-brand-gold/60 underline-offset-4 transition hover:text-brand-gold"
          >
            Enviar otra consulta
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="quote-form mx-auto w-full max-w-3xl space-y-6 rounded-[1.75rem] border border-brand-cream/10 bg-brand-charcoal p-6 text-brand-cream shadow-xl sm:p-8"
    >
      <fieldset className="space-y-4">
        <legend className="text-xs font-bold uppercase tracking-widest text-brand-gold">
          Datos de contacto
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-semibold text-brand-cream/75">
            Nombre
            <input
              id="nombre"
              name="nombre"
              type="text"
              autoComplete="name"
              value={formData.nombre}
              onChange={updateField}
              placeholder="Ej: Camila Rojas"
              required
              className={controlClass}
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-brand-cream/75">
            Número telefónico
            <input
              id="telefono"
              name="telefono"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={formData.telefono}
              onChange={updateField}
              placeholder="Ej: +56 9 1234 5678"
              required
              className={controlClass}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t border-brand-cream/10 pt-5">
        <legend className="text-xs font-bold uppercase tracking-widest text-brand-gold">
          Datos del evento
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-semibold text-brand-cream/75">
            Tipo de evento
            <select
              id="tipoEvento"
              name="tipoEvento"
              value={formData.tipoEvento}
              onChange={updateField}
              required
              className={controlClass}
            >
              <option value="" disabled className="bg-brand-charcoal">
                Selecciona un tipo
              </option>
              <option value="Matrimonio" className="bg-brand-charcoal">
                Matrimonio
              </option>
              <option value="Evento de Empresa" className="bg-brand-charcoal">
                Evento de Empresa
              </option>
              <option value="Celebración Particular" className="bg-brand-charcoal">
                Celebración Particular
              </option>
              <option value="Cumpleaños" className="bg-brand-charcoal">
                Cumpleaños
              </option>
              <option value="Otro" className="bg-brand-charcoal">
                Otro
              </option>
            </select>
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-brand-cream/75">
            Fecha del evento
            <input
              id="fecha"
              name="fecha"
              type="date"
              value={formData.fecha}
              onChange={updateField}
              required
              className={controlClass}
            />
          </label>

          {formData.tipoEvento === "Otro" && (
            <label className="space-y-1.5 text-xs font-semibold text-brand-cream/75 sm:col-span-2">
              Especifica el tipo de evento
              <input
                id="otroTipoEvento"
                name="otroTipoEvento"
                type="text"
                value={formData.otroTipoEvento}
                onChange={updateField}
                placeholder="Ej: Aniversario, graduación, bautizo..."
                required
                className={controlClass}
              />
            </label>
          )}

          <label className="space-y-1.5 text-xs font-semibold text-brand-cream/75">
            Comuna
            <input
              id="comuna"
              name="comuna"
              type="text"
              value={formData.comuna}
              onChange={updateField}
              placeholder="Ej: Concepción"
              required
              className={controlClass}
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-brand-cream/75">
            Cantidad estimada de invitados
            <input
              id="invitados"
              name="invitados"
              type="number"
              inputMode="numeric"
              value={formData.invitados}
              onChange={updateField}
              min="1"
              placeholder="Ej: 100"
              required
              className={controlClass}
            />
          </label>

          <label
            className={`space-y-1.5 text-xs font-semibold text-brand-cream/75 ${
              formData.espacioTrabajo === "Otro" ? "" : "sm:col-span-2"
            }`}
          >
            Espacio donde se trabajará
            <select
              id="espacioTrabajo"
              name="espacioTrabajo"
              value={formData.espacioTrabajo}
              onChange={updateField}
              required
              className={controlClass}
            >
              <option value="" disabled className="bg-brand-charcoal">
                Selecciona el espacio
              </option>
              {espacioOptions.map((option) => (
                <option key={option} value={option} className="bg-brand-charcoal">
                  {option}
                </option>
              ))}
            </select>
          </label>

          {formData.espacioTrabajo === "Otro" && (
            <label className="space-y-1.5 text-xs font-semibold text-brand-cream/75">
              Especifica el espacio donde se trabajará
              <input
                id="otroEspacioTrabajo"
                name="otroEspacioTrabajo"
                type="text"
                value={formData.otroEspacioTrabajo}
                onChange={updateField}
                placeholder="Ej: Viña, playa, terraza, galpón..."
                required
                className={controlClass}
              />
            </label>
          )}
        </div>
      </fieldset>

      <details className="rounded-2xl border border-brand-cream/10 bg-brand-cream/5 p-4 open:bg-brand-cream/[0.07]">
        <summary className="cursor-pointer list-none text-sm font-semibold text-brand-cream marker:hidden">
          Agregar servicios a la cotización <span className="ml-2 text-xs font-medium text-brand-cream/55">Opcional</span>
        </summary>
        <div className="mt-5 space-y-6 border-t border-brand-cream/10 pt-5">
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-widest text-brand-gold">
              Propuesta gastronómica
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(gastronomiaLabels) as GastronomiaKey[]).map((key) => (
                <label
                  key={key}
                  className="flex min-h-11 items-center gap-3 rounded-xl border border-brand-cream/10 px-3 text-sm hover:border-brand-gold/50"
                >
                  <input
                    type="checkbox"
                    checked={formData.gastronomia[key]}
                    onChange={(event) => updateCheckbox("gastronomia", key, event.target.checked)}
                    className="size-4 accent-brand-gold"
                  />
                  {gastronomiaLabels[key]}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-widest text-brand-gold">
              Servicios adicionales
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(adicionalLabels) as AdicionalKey[]).map((key) => (
                <label
                  key={key}
                  className="flex min-h-11 items-center gap-3 rounded-xl border border-brand-cream/10 px-3 text-sm hover:border-brand-gold/50"
                >
                  <input
                    type="checkbox"
                    checked={formData.adicionales[key]}
                    onChange={(event) => updateCheckbox("adicionales", key, event.target.checked)}
                    className="size-4 accent-brand-gold"
                  />
                  {adicionalLabels[key]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </details>

      {submitError && (
        <div
          role="alert"
          className="space-y-3 rounded-2xl border border-amber-400/50 bg-amber-950/40 p-4 text-xs text-amber-100"
        >
          <p className="font-semibold">{submitError.message}</p>
          <a
            href={submitError.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center justify-center rounded-full bg-emerald-600 px-5 text-xs font-bold text-white transition hover:bg-emerald-500"
          >
            Enviar por WhatsApp ahora
          </a>
        </div>
      )}

      <div className="space-y-3">
        <Button
          type="submit"
          variant="primary"
          disabled={submitting}
          className="w-full disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting
            ? "Enviando solicitud..."
            : "Enviar solicitud de cotización"}
        </Button>
        <p className="text-center text-xs leading-relaxed text-brand-cream/70">
          Al enviar tu solicitud, nuestro equipo la recibirá de inmediato en
          nuestra plataforma y te contactaremos{" "}
          <strong className="text-brand-gold">
            a la brevedad o al siguiente día hábil
          </strong>
          . Luego podrás ir opcionalmente a WhatsApp si deseas respuesta rápida.
        </p>
      </div>
    </form>
  );
}
