import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { calculateQuote } from "@/lib/cotizador/calculator";
import {
  normalizeForExport,
  parseAndValidateQuoteJson,
} from "@/lib/cotizador/schema";
import { getSql } from "@/lib/db";
import { requireApiSession } from "@/lib/crm/auth";
import { normalizeClPhone } from "@/lib/crm/constants";
import { mapQuoteRow } from "@/lib/crm/mappers";

const saveQuoteSchema = z.object({
  document: z.record(z.string(), z.unknown()),
  dealId: z.number().int().positive().nullable().optional(),
  clientId: z.number().int().positive().nullable().optional(),
  autoCreateDeal: z.boolean().optional().default(true),
  createNewVersion: z.boolean().optional().default(false),
  status: z
    .enum(["borrador", "enviada", "aprobada", "rechazada", "vencida"])
    .optional(),
});

async function generateUniqueQuoteNumber(
  sql: ReturnType<typeof getSql>,
  preferred: string,
  version: number
): Promise<string> {
  const cleanPref = (preferred || "").trim().toUpperCase();
  const isGeneric =
    !cleanPref ||
    cleanPref === "FDP-BORRADOR" ||
    /^FDP-\d{4}-\d{3}$/.test(cleanPref);

  if (!isGeneric) {
    const existing = await sql`
      SELECT id FROM quotes WHERE quote_number = ${cleanPref} LIMIT 1
    `;
    if (existing.length === 0) return cleanPref;

    // Try with -v{version} suffix
    const base = cleanPref.replace(/-V\d+$/i, "");
    let v = Math.max(2, version);
    while (v < 200) {
      const candidate = `${base}-V${v}`;
      const hit = await sql`
        SELECT id FROM quotes WHERE quote_number = ${candidate} LIMIT 1
      `;
      if (hit.length === 0) return candidate;
      v += 1;
    }
  }

  const year = new Date().getFullYear();
  const rows = await sql`
    SELECT count(*)::int AS cnt FROM quotes WHERE quote_number LIKE ${`FDP-${year}-%`}
  `;
  let seq = Number(rows[0]?.cnt || 0) + 1;
  while (seq < 99999) {
    const candidate = `FDP-${year}-${String(seq).padStart(4, "0")}`;
    const hit = await sql`
      SELECT id FROM quotes WHERE quote_number = ${candidate} LIMIT 1
    `;
    if (hit.length === 0) return candidate;
    seq += 1;
  }
  return `FDP-${year}-${Date.now().toString(36).toUpperCase()}`;
}

export async function GET(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const sp = request.nextUrl.searchParams;
    const status = (sp.get("status") || "").trim();
    const dealIdParam = sp.get("dealId");
    const search = (sp.get("search") || "").trim();
    const includeDoc = sp.get("includeDoc") === "true";

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status && status !== "todos") {
      params.push(status);
      conditions.push(`q.status = $${params.length}`);
    }
    if (dealIdParam && Number.isInteger(Number(dealIdParam))) {
      params.push(Number(dealIdParam));
      conditions.push(`q.deal_id = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(q.quote_number ILIKE $${idx} OR q.client_name ILIKE $${idx} OR q.event_title ILIKE $${idx} OR q.location ILIKE $${idx})`
      );
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const sql = getSql();
    const rows = await sql.query(
      `
        SELECT
          q.id, q.quote_number, q.version, q.client_id, q.deal_id, q.status, q.format,
          q.event_title, q.client_name, q.event_date, q.pax, q.location,
          q.neto_clp, q.iva_clp, q.total_clp, q.price_per_pax_clp, q.include_iva,
          q.meat_total_kg, q.total_bocados, q.total_staff,
          q.sent_at, q.approved_at, q.created_at, q.updated_at,
          ${includeDoc ? "q.document_json," : ""}
          d.title AS deal_title,
          d.stage AS deal_stage
        FROM quotes q
        LEFT JOIN deals d ON d.id = q.deal_id
        ${whereSql}
        ORDER BY q.updated_at DESC, q.id DESC
      `,
      params
    );

    return NextResponse.json({
      quotes: rows.map((r) =>
        mapQuoteRow(r as Record<string, unknown>, includeDoc)
      ),
    });
  } catch (err) {
    console.error("List quotes error:", err);
    return NextResponse.json(
      { error: "No se pudieron cargar las cotizaciones." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const startedAt = performance.now();
  try {
    const body = await request.json();
    const parsed = saveQuoteSchema.safeParse(body);
    if (!parsed.success) {
      metric("crm.quotes.saved", 1, { action: "create", outcome: "invalid" });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const validated = parseAndValidateQuoteJson(
      JSON.stringify(parsed.data.document)
    );
    if (!validated.ok) {
      metric("crm.quotes.saved", 1, { action: "create", outcome: "invalid" });
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const sql = getSql();
    const normalizedDoc = normalizeForExport(validated.doc);
    const nextVersion = parsed.data.createNewVersion
      ? Math.max(1, normalizedDoc.meta.version + 1)
      : Math.max(1, normalizedDoc.meta.version || 1);

    const quoteNumber = await generateUniqueQuoteNumber(
      sql,
      parsed.data.createNewVersion
        ? `${normalizedDoc.meta.quoteId.replace(/-V\d+$/i, "")}-V${nextVersion}`
        : normalizedDoc.meta.quoteId,
      nextVersion
    );

    const finalStatus = parsed.data.status ?? normalizedDoc.meta.status;
    normalizedDoc.meta.quoteId = quoteNumber;
    normalizedDoc.meta.version = nextVersion;
    normalizedDoc.meta.status =
      finalStatus === "rechazada" || finalStatus === "vencida"
        ? "enviada"
        : finalStatus;

    const breakdown = calculateQuote(normalizedDoc);

    let dealId = parsed.data.dealId ?? null;
    let clientId = parsed.data.clientId ?? null;

    if (dealId && !clientId) {
      const dealRows = await sql`
        SELECT client_id FROM deals WHERE id = ${dealId} LIMIT 1
      `;
      if (dealRows.length > 0) {
        clientId = Number(dealRows[0].client_id);
      } else {
        dealId = null;
      }
    }

    const clientName =
      normalizedDoc.event.clientName.trim() ||
      normalizedDoc.event.eventTitle.trim() ||
      "Cliente Cotizador";
    const eventTitle =
      normalizedDoc.event.eventTitle.trim() ||
      `${clientName} · ${normalizedDoc.event.pax} PAX`;
    const eventDate = /^\d{4}-\d{2}-\d{2}$/.test(normalizedDoc.event.date)
      ? normalizedDoc.event.date
      : null;

    if (!dealId && parsed.data.autoCreateDeal) {
      if (!clientId) {
        const normPhone = normalizeClPhone(normalizedDoc.event.contactPhone);
        if (normPhone.length >= 8) {
          const hit = await sql`
            SELECT id FROM clients
            WHERE regexp_replace(phone, '[^0-9]', '', 'g') = ${normPhone}
            ORDER BY id DESC LIMIT 1
          `;
          if (hit.length > 0) clientId = Number(hit[0].id);
        }
      }
      if (!clientId) {
        const clientType =
          normalizedDoc.event.eventType === "matrimonio"
            ? "novios"
            : normalizedDoc.event.eventType === "corporativo"
            ? "empresa"
            : "particular";
        const newClients = await sql`
          INSERT INTO clients (name, phone, email, comuna, client_type, source)
          VALUES (
            ${clientName},
            ${normalizedDoc.event.contactPhone},
            ${normalizedDoc.event.contactEmail},
            ${normalizedDoc.event.location},
            ${clientType},
            ${normalizedDoc.event.channel === "matrimonios_cl" ? "matrimonios_cl" : "otro"}
          )
          RETURNING id
        `;
        clientId = Number(newClients[0].id);
      }

      const initialStage =
        finalStatus === "aprobada"
          ? "reservado"
          : finalStatus === "enviada"
          ? "cotizado"
          : "contactado";

      const newDeals = await sql`
        INSERT INTO deals (
          client_id, title, stage, priority, event_type, event_type_custom,
          event_date, time_range, comuna, work_space, pax, channel,
          estimated_value_clp, notes, created_by_user_id
        )
        VALUES (
          ${clientId}, ${eventTitle}, ${initialStage},
          ${normalizedDoc.event.pax >= 100 ? "alta" : "media"},
          ${normalizedDoc.event.eventType},
          ${normalizedDoc.event.eventTypeCustom},
          ${eventDate}, ${normalizedDoc.event.timeRange},
          ${normalizedDoc.event.location}, ${normalizedDoc.event.workSpace},
          ${normalizedDoc.event.pax}, ${normalizedDoc.event.channel},
          ${breakdown.total}, ${normalizedDoc.event.notes}, ${auth.session.id}
        )
        RETURNING id
      `;
      dealId = Number(newDeals[0].id);
    }

    const inserted = await sql`
      INSERT INTO quotes (
        quote_number, version, client_id, deal_id, status, format,
        event_title, client_name, event_date, pax, location,
        neto_clp, iva_clp, total_clp, price_per_pax_clp, include_iva,
        meat_total_kg, total_bocados, total_staff, document_json,
        sent_at, approved_at, created_by_user_id
      )
      VALUES (
        ${quoteNumber}, ${nextVersion}, ${clientId}, ${dealId}, ${finalStatus}, ${normalizedDoc.format},
        ${eventTitle}, ${clientName}, ${eventDate}, ${normalizedDoc.event.pax}, ${normalizedDoc.event.location},
        ${breakdown.neto}, ${breakdown.iva}, ${breakdown.total}, ${breakdown.pricePerPax}, ${normalizedDoc.commercial.includeIva},
        ${breakdown.meatTotalKg}, ${breakdown.totalBocados}, ${breakdown.totalStaff}, ${JSON.stringify(normalizedDoc)}::jsonb,
        ${finalStatus === "enviada" || finalStatus === "aprobada" ? new Date().toISOString() : null},
        ${finalStatus === "aprobada" ? new Date().toISOString() : null},
        ${auth.session.id}
      )
      RETURNING *
    `;

    const savedQuote = inserted[0] as Record<string, unknown>;
    const savedQuoteId = Number(savedQuote.id);

    if (dealId) {
      // Sync deal estimated value and optionally advance stage
      const dealRows = await sql`
        SELECT stage, client_id FROM deals WHERE id = ${dealId} LIMIT 1
      `;
      if (dealRows.length > 0) {
        const currentStage = String(dealRows[0].stage);
        let nextStage = currentStage;
        if (
          finalStatus === "aprobada" &&
          ["nuevo_lead", "contactado", "cotizado", "negociacion"].includes(currentStage)
        ) {
          nextStage = "reservado";
        } else if (
          finalStatus === "enviada" &&
          ["nuevo_lead", "contactado"].includes(currentStage)
        ) {
          nextStage = "cotizado";
        }

        await sql`
          UPDATE deals
          SET
            estimated_value_clp = ${breakdown.total},
            pax = COALESCE(NULLIF(${normalizedDoc.event.pax}, 0), pax),
            event_date = COALESCE(${eventDate}::date, event_date),
            stage = ${nextStage}
          WHERE id = ${dealId}
        `;

        await sql`
          INSERT INTO activities (deal_id, client_id, quote_id, type, title, body, created_by_user_id)
          VALUES (
            ${dealId},
            ${Number(dealRows[0].client_id)},
            ${savedQuoteId},
            'sistema',
            ${`Cotización ${quoteNumber} guardada (v${nextVersion})`},
            ${`Estado: ${finalStatus} · ${normalizedDoc.event.pax} PAX · Total: $${breakdown.total.toLocaleString("es-CL")}`},
            ${auth.session.id}
          )
        `;
      }
    }

    metric("crm.quotes.saved", 1, { action: "create", outcome: "success" });

    return NextResponse.json(
      { quote: mapQuoteRow(savedQuote, true) },
      { status: 201 }
    );
  } catch (err) {
    console.error("Save quote error:", err);
    metric("crm.quotes.saved", 1, { action: "create", outcome: "error" });
    return NextResponse.json(
      { error: "No se pudo guardar la cotización en Neon Postgres." },
      { status: 500 }
    );
  } finally {
    metric("crm.quotes.duration_ms", performance.now() - startedAt, {
      action: "create",
    });
  }
}
