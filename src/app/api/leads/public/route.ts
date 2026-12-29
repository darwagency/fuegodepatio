import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getSql } from "@/lib/db";
import {
  mapLandingEventTypeToSlug,
  normalizeClPhone,
} from "@/lib/crm/constants";

const publicLeadSchema = z.object({
  nombre: z.string().trim().min(1, "Nombre requerido").max(160),
  telefono: z.string().trim().min(1, "Teléfono requerido").max(60),
  fecha: z.string().trim().optional().default(""),
  comuna: z.string().trim().optional().default(""),
  tipoEvento: z.string().trim().optional().default(""),
  otroTipoEvento: z.string().trim().optional().default(""),
  espacioTrabajo: z.string().trim().optional().default(""),
  otroEspacioTrabajo: z.string().trim().optional().default(""),
  invitados: z.union([z.number(), z.string()]).optional().default(50),
  gastronomia: z.array(z.string().trim()).optional().default([]),
  adicionales: z.array(z.string().trim()).optional().default([]),
  website: z.string().optional().default(""), // Honeypot
});

export async function POST(request: NextRequest) {
  const startedAt = performance.now();
  try {
    const body = await request.json();
    const parsed = publicLeadSchema.safeParse(body);
    if (!parsed.success) {
      metric("crm.leads.created", 1, { source: "web", outcome: "invalid" });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    // Silent honeypot drop for bots
    if (parsed.data.website.trim().length > 0) {
      return NextResponse.json({ ok: true });
    }

    const sql = getSql();
    const nombre = parsed.data.nombre;
    const rawPhone = parsed.data.telefono;
    const normPhone = normalizeClPhone(rawPhone);
    const pax = Math.max(
      1,
      Math.min(5000, Math.round(Number(parsed.data.invitados) || 50))
    );
    const eventDate = /^\d{4}-\d{2}-\d{2}$/.test(parsed.data.fecha)
      ? parsed.data.fecha
      : null;
    const eventSlug = mapLandingEventTypeToSlug(parsed.data.tipoEvento);
    const eventTypeLabel =
      parsed.data.tipoEvento === "Otro" && parsed.data.otroTipoEvento
        ? parsed.data.otroTipoEvento
        : parsed.data.tipoEvento || "Evento";
    const workSpaceFinal =
      parsed.data.espacioTrabajo === "Otro" && parsed.data.otroEspacioTrabajo
        ? `Otro (${parsed.data.otroEspacioTrabajo})`
        : parsed.data.espacioTrabajo;
    const clientType =
      eventSlug === "matrimonio"
        ? "novios"
        : eventSlug === "corporativo"
        ? "empresa"
        : "particular";

    // Match existing client by normalized phone digits
    let clientId: number | null = null;
    if (normPhone.length >= 8) {
      const existing = await sql`
        SELECT id
        FROM clients
        WHERE regexp_replace(phone, '[^0-9]', '', 'g') = ${normPhone}
          AND is_demo = false
        ORDER BY id DESC
        LIMIT 1
      `;
      if (existing.length > 0) {
        clientId = Number(existing[0].id);
      }
    }

    if (!clientId) {
      const insertedClients = await sql`
        INSERT INTO clients (name, phone, comuna, client_type, source, notes)
        VALUES (${nombre}, ${rawPhone}, ${parsed.data.comuna}, ${clientType}, 'web', 'Ingresado desde formulario web')
        RETURNING id
      `;
      clientId = Number(insertedClients[0].id);
    }

    const dealTitle = `${eventTypeLabel} — ${nombre} · ${pax} PAX`;
    const gastroList = parsed.data.gastronomia.filter(Boolean);
    const extrasList = parsed.data.adicionales.filter(Boolean);

    const insertedDeals = await sql`
      INSERT INTO deals (
        client_id, title, stage, priority, event_type, event_type_custom,
        event_date, comuna, work_space, pax, channel,
        interested_gastronomy, interested_extras, estimated_value_clp,
        next_follow_up_at, notes
      )
      VALUES (
        ${clientId},
        ${dealTitle},
        'nuevo_lead',
        ${pax >= 100 ? "alta" : "media"},
        ${eventSlug},
        ${eventSlug === "otro" ? parsed.data.otroTipoEvento : ""},
        ${eventDate},
        ${parsed.data.comuna},
        ${workSpaceFinal},
        ${pax},
        'web',
        ${gastroList},
        ${extrasList},
        0,
        now() + interval '1 day',
        'Solicitud enviada desde formulario público de la web.'
      )
      RETURNING id
    `;
    const dealId = Number(insertedDeals[0].id);

    const detailLines = [
      `Invitados: ${pax} PAX`,
      eventDate ? `Fecha: ${eventDate}` : null,
      parsed.data.comuna ? `Comuna: ${parsed.data.comuna}` : null,
      workSpaceFinal ? `Espacio: ${workSpaceFinal}` : null,
      gastroList.length > 0 ? `Gastronomía: ${gastroList.join(", ")}` : null,
      extrasList.length > 0 ? `Adicionales: ${extrasList.join(", ")}` : null,
    ].filter(Boolean);

    await sql`
      INSERT INTO activities (deal_id, client_id, type, title, body, due_at)
      VALUES (
        ${dealId},
        ${clientId},
        'sistema',
        'Solicitud recibida desde formulario web',
        ${detailLines.join(" · ")},
        now() + interval '1 day'
      )
    `;

    metric("crm.leads.created", 1, { source: "web", outcome: "success" });
    return NextResponse.json({ ok: true, clientId, dealId }, { status: 201 });
  } catch (err) {
    console.error("Public lead intake error:", err);
    metric("crm.leads.created", 1, { source: "web", outcome: "error" });
    return NextResponse.json(
      { error: "No se pudo registrar la solicitud." },
      { status: 500 }
    );
  } finally {
    metric("crm.leads.duration_ms", performance.now() - startedAt, {
      source: "web",
    });
  }
}
