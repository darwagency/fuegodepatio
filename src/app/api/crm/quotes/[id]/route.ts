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
import { isValidId } from "@/lib/crm/constants";
import { mapQuoteRow } from "@/lib/crm/mappers";

const patchQuoteSchema = z.object({
  document: z.record(z.string(), z.unknown()).optional(),
  dealId: z.number().int().positive().nullable().optional(),
  clientId: z.number().int().positive().nullable().optional(),
  status: z
    .enum(["borrador", "enviada", "aprobada", "rechazada", "vencida"])
    .optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const quoteId = isValidId(rawId);
  if (!quoteId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT q.*, d.title AS deal_title, d.stage AS deal_stage
      FROM quotes q
      LEFT JOIN deals d ON d.id = q.deal_id
      WHERE q.id = ${quoteId}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Cotización no encontrada" },
        { status: 404 }
      );
    }
    return NextResponse.json({
      quote: mapQuoteRow(rows[0] as Record<string, unknown>, true),
    });
  } catch (err) {
    console.error("Get quote error:", err);
    return NextResponse.json(
      { error: "No se pudo cargar la cotización." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const quoteId = isValidId(rawId);
  if (!quoteId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const startedAt = performance.now();
  try {
    const body = await request.json();
    const parsed = patchQuoteSchema.safeParse(body);
    if (!parsed.success) {
      metric("crm.quotes.saved", 1, { action: "update", outcome: "invalid" });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const sql = getSql();
    const existingRows = await sql`
      SELECT * FROM quotes WHERE id = ${quoteId} LIMIT 1
    `;
    if (existingRows.length === 0) {
      return NextResponse.json(
        { error: "Cotización no encontrada" },
        { status: 404 }
      );
    }
    const existing = existingRows[0] as Record<string, unknown>;

    const nextDealId =
      parsed.data.dealId !== undefined
        ? parsed.data.dealId
        : existing.deal_id
        ? Number(existing.deal_id)
        : null;
    let nextClientId =
      parsed.data.clientId !== undefined
        ? parsed.data.clientId
        : existing.client_id
        ? Number(existing.client_id)
        : null;

    if (nextDealId && !nextClientId) {
      const dr = await sql`
        SELECT client_id FROM deals WHERE id = ${nextDealId} LIMIT 1
      `;
      if (dr.length > 0) nextClientId = Number(dr[0].client_id);
    }

    const rawDoc = parsed.data.document ?? existing.document_json;
    const validated = parseAndValidateQuoteJson(JSON.stringify(rawDoc));
    if (!validated.ok) {
      metric("crm.quotes.saved", 1, { action: "update", outcome: "invalid" });
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const normalizedDoc = normalizeForExport(validated.doc);
    const nextStatus =
      parsed.data.status ??
      (parsed.data.document ? normalizedDoc.meta.status : String(existing.status));

    normalizedDoc.meta.quoteId = String(existing.quote_number);
    normalizedDoc.meta.status =
      nextStatus === "rechazada" || nextStatus === "vencida"
        ? "enviada"
        : (nextStatus as "borrador" | "enviada" | "aprobada");

    const breakdown = calculateQuote(normalizedDoc);
    const eventDate = /^\d{4}-\d{2}-\d{2}$/.test(normalizedDoc.event.date)
      ? normalizedDoc.event.date
      : null;
    const clientName =
      normalizedDoc.event.clientName.trim() ||
      normalizedDoc.event.eventTitle.trim() ||
      String(existing.client_name || "Cliente");
    const eventTitle =
      normalizedDoc.event.eventTitle.trim() ||
      String(existing.event_title || clientName);

    const updated = await sql`
      UPDATE quotes
      SET
        client_id = ${nextClientId},
        deal_id = ${nextDealId},
        status = ${nextStatus},
        format = ${normalizedDoc.format},
        event_title = ${eventTitle},
        client_name = ${clientName},
        event_date = ${eventDate},
        pax = ${normalizedDoc.event.pax},
        location = ${normalizedDoc.event.location},
        neto_clp = ${breakdown.neto},
        iva_clp = ${breakdown.iva},
        total_clp = ${breakdown.total},
        price_per_pax_clp = ${breakdown.pricePerPax},
        include_iva = ${normalizedDoc.commercial.includeIva},
        meat_total_kg = ${breakdown.meatTotalKg},
        total_bocados = ${breakdown.totalBocados},
        total_staff = ${breakdown.totalStaff},
        document_json = ${JSON.stringify(normalizedDoc)}::jsonb,
        sent_at = CASE
          WHEN ${nextStatus} IN ('enviada', 'aprobada') AND sent_at IS NULL THEN now()
          ELSE sent_at
        END,
        approved_at = CASE
          WHEN ${nextStatus} = 'aprobada' AND approved_at IS NULL THEN now()
          ELSE approved_at
        END
      WHERE id = ${quoteId}
      RETURNING *
    `;

    if (nextDealId) {
      const dr = await sql`
        SELECT stage, client_id FROM deals WHERE id = ${nextDealId} LIMIT 1
      `;
      if (dr.length > 0) {
        const curStage = String(dr[0].stage);
        let nextStage = curStage;
        if (
          nextStatus === "aprobada" &&
          ["nuevo_lead", "contactado", "cotizado", "negociacion"].includes(curStage)
        ) {
          nextStage = "reservado";
        } else if (
          nextStatus === "enviada" &&
          ["nuevo_lead", "contactado"].includes(curStage)
        ) {
          nextStage = "cotizado";
        }

        await sql`
          UPDATE deals
          SET
            estimated_value_clp = ${breakdown.total},
            pax = ${normalizedDoc.event.pax},
            event_date = COALESCE(${eventDate}::date, event_date),
            stage = ${nextStage}
          WHERE id = ${nextDealId}
        `;

        if (parsed.data.status && parsed.data.status !== String(existing.status)) {
          await sql`
            INSERT INTO activities (deal_id, client_id, quote_id, type, title, body, created_by_user_id)
            VALUES (
              ${nextDealId},
              ${Number(dr[0].client_id)},
              ${quoteId},
              'sistema',
              ${`Cotización ${String(existing.quote_number)} → ${nextStatus}`},
              ${`Total: $${breakdown.total.toLocaleString("es-CL")}`},
              ${auth.session.id}
            )
          `;
        }
      }
    }

    metric("crm.quotes.saved", 1, { action: "update", outcome: "success" });
    return NextResponse.json({
      quote: mapQuoteRow(updated[0] as Record<string, unknown>, true),
    });
  } catch (err) {
    console.error("Update quote error:", err);
    metric("crm.quotes.saved", 1, { action: "update", outcome: "error" });
    return NextResponse.json(
      { error: "No se pudo actualizar la cotización." },
      { status: 500 }
    );
  } finally {
    metric("crm.quotes.duration_ms", performance.now() - startedAt, {
      action: "update",
    });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const { id: rawId } = await params;
  const quoteId = isValidId(rawId);
  if (!quoteId) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const deleted = await sql`
      DELETE FROM quotes WHERE id = ${quoteId} RETURNING id
    `;
    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "Cotización no encontrada" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete quote error:", err);
    return NextResponse.json(
      { error: "No se pudo eliminar la cotización." },
      { status: 500 }
    );
  }
}
