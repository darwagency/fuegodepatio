import { calculateQuote } from "@/lib/cotizador/calculator";
import {
  APP_ID,
  DEFAULT_PDF_OPTIONS,
  DEFAULT_MEAT_CUTS,
  SCHEMA_VERSION,
  clonePricing,
} from "@/lib/cotizador/catalog";
import type { QuoteDocumentV1 } from "@/lib/cotizador/types";
import type { getSql } from "@/lib/db";

type SqlClient = ReturnType<typeof getSql>;

export function buildShowcaseDemoQuoteDoc(): QuoteDocumentV1 {
  return {
    schemaVersion: SCHEMA_VERSION,
    app: APP_ID,
    updatedAt: new Date().toISOString(),
    meta: {
      quoteId: "FDP-DEMO-001",
      version: 1,
      status: "aprobada",
      templateName: "Ejemplo Completo · Matrimonio 120 PAX",
    },
    event: {
      clientName: "Valentina & Tomás (Ejemplo)",
      eventTitle: "Matrimonio Valentina & Tomás (Ejemplo)",
      eventType: "matrimonio",
      eventTypeCustom: "",
      date: "2027-03-20",
      timeRange: "13:00 a 01:00 hrs",
      location: "Yumbel (Granja Matilde)",
      workSpace: "Parcela / Aire libre",
      pax: 120,
      contactPhone: "+56 9 8412 3340",
      contactEmail: "ejemplo.novios@fuegodepatio.cl",
      channel: "matrimonios_cl",
      season: "2026 - 2027",
      notes:
        "Registro de ejemplo que muestra todos los campos del CRM y cotizador. Puedes eliminarlo desde el Resumen o Configuración cuando ya domines la intranet.",
      customFields: [
        {
          id: "cf-demo-1",
          label: "Hora de montaje",
          value: "Viernes 19 de marzo, 15:00 hrs",
          showInPdf: true,
        },
        {
          id: "cf-demo-2",
          label: "Restricciones / Alergias",
          value: "8 menús vegetarianos y 2 sin gluten",
          showInPdf: true,
        },
      ],
    },
    format: "buffet_asador",
    pricing: clonePricing(),
    menu: {
      meatGramsPerPax: 450,
      meatFixedTotalKg: null,
      selectedCuts: [...DEFAULT_MEAT_CUTS],
      corderoCount: 1,
      cocktail: {
        enabled: true,
        mode: "per_pax",
        bocadosPerPax: 6,
        fixedTotalBocados: 720,
        selectedItems: [
          "cev_salmon",
          "bro_camaron_tempura",
          "bru_damasco_serrano",
          "emp_mechada_queso",
          "gre_pastelera_ave",
          "qui_espinaca_queso",
        ],
        customItems: [],
      },
      mediterranea: true,
      hotSides: [
        "Especiales veggies (asados, rellenos, ratatouille y confitados en sartén de hierro)",
        "Puré de zapallo camote al rescoldo",
        "Pastelera de choclo",
      ],
      coldSides: [
        "Chilena (tomate, cebolla blanca y cilantro)",
        "La Chocla (choclo desgranado, palmito, ciboulette y lactonesa)",
        "Coleslaw (repollo morado, blanco, zanahoria y salsa yogur jengibre)",
        "Verde Hidropónica (lechuga hidropónica, rúcula, berros y dressing limón eneldo)",
        "Mediterránea (quinoa tricolor, cherry, pepino, aceitunas y queso)",
        "Carpaccio Veggie (betarraga, pepino, zucchini y dressing limón alcaparra)",
      ],
      mesonCampestre: false,
      desserts: {
        enabled: true,
        unitsPerPax: 3,
        selectedItems: [
          "Leche asada",
          "Tiramisú siciliano",
          "Panna cotta de frutos rojos",
        ],
      },
      coffeeStation: true,
      drinks: {
        mode: "barra_completa",
        mocktails: true,
        selectedSpirits: ["Pisco", "Whisky", "Gin", "Ron"],
        notes: "Barra abierta 5 horas + estación de mocktails sin alcohol.",
      },
      trasnoche: { enabled: false, items: [] },
      tableware: "vajilla_completa",
      diningFurniture: false,
    },
    staffing: {
      autoCalculate: true,
      chefAsador: 2,
      cocineros: 6,
      copero: 1,
      garzones: 8,
      barman: 1,
      ayudanteBarman: 1,
      encargadoSalon: 1,
    },
    extras: [
      { id: "shop_cerveza_30l", qty: 1 },
      { id: "altar_basico", qty: 1 },
    ],
    customItems: [
      {
        id: "ci-demo-1",
        name: "Menú Infantil (10 niños)",
        detail: "Nuggets artesanales, papas rústicas y jugos naturales.",
        category: "gastronomia",
        billingMode: "fixed",
        qty: 10,
        unitLabel: "niño",
        unitPrice: 18000,
        enabled: true,
      },
    ],
    customSections: [
      {
        id: "cs-demo-1",
        title: "Cronograma del Evento",
        content:
          "Recepción: 13:00 hrs · Cóctel: 13:30 hrs · Almuerzo Buffet: 15:00 hrs · Postres y café: 17:30 hrs · Barra abierta hasta 22:30 hrs.",
        showInPdf: true,
      },
    ],
    scope: {
      mode: "auto_plus_custom",
      customIncluded: [],
      customNotIncluded: [],
    },
    venue: {
      venueId: "granja_matilde",
      optionId: "arriendo",
      customPrice: null,
    },
    logistics: {
      travelZone: "alrededores",
      travelFee: 120000,
      travelNotes: "Traslado equipo y parrillas a Granja Matilde, Yumbel.",
    },
    commercial: {
      matrimoniosClDiscount: true,
      extraDiscountType: "fixed",
      extraDiscountValue: 0,
      manualAdjustment: 0,
      manualAdjustmentReason: "",
      includeIva: false,
      validityDays: 30,
      paymentSchedule: [30, 30, 40],
      customTermsNotes:
        "Ejemplo de propuesta con descuento Matrimonios.cl (-3%) e ítem a medida.",
      disabledStandardTerms: [],
      customClauses: [],
      pdfOptions: {
        ...DEFAULT_PDF_OPTIONS,
        headerLabel: "PROPUESTA DE EJEMPLO (DEMO)",
        pricingDisplay: "detallado",
      },
    },
  };
}

export async function seedSingleDemoExample(
  sql: SqlClient,
  createdByUserId: number | null = null
): Promise<{ clientId: number; dealId: number; quoteId: number }> {
  const existing = await sql`
    SELECT id FROM clients WHERE is_demo = true LIMIT 1
  `;
  if (existing.length > 0) {
    const [d] = await sql`
      SELECT id FROM deals WHERE client_id = ${Number(existing[0].id)} LIMIT 1
    `;
    const [q] = await sql`
      SELECT id FROM quotes WHERE is_demo = true LIMIT 1
    `;
    return {
      clientId: Number(existing[0].id),
      dealId: d ? Number(d.id) : 0,
      quoteId: q ? Number(q.id) : 0,
    };
  }

  const doc = buildShowcaseDemoQuoteDoc();
  const breakdown = calculateQuote(doc);

  const [client] = await sql`
    INSERT INTO clients (
      name, company, rut, phone, email, comuna, client_type, source, notes, is_demo
    )
    VALUES (
      'Valentina & Tomás (Ejemplo)',
      'Evento Familiar · Demo',
      '12.345.678-9',
      '+56 9 8412 3340',
      'ejemplo.novios@fuegodepatio.cl',
      'Yumbel',
      'novios',
      'matrimonios_cl',
      'Cliente de prueba para recorrer ficha 360°, cotizador, calendario y pagos. Puedes eliminarlo en 1 clic.',
      true
    )
    RETURNING id
  `;
  const clientId = Number(client.id);

  const [deal] = await sql`
    INSERT INTO deals (
      client_id, title, stage, priority, event_type, event_date, time_range,
      comuna, venue_name, work_space, pax, channel, interested_gastronomy,
      interested_extras, estimated_value_clp, next_follow_up_at, notes,
      is_demo, created_by_user_id
    )
    VALUES (
      ${clientId},
      'Matrimonio Valentina & Tomás (Ejemplo)',
      'reservado',
      'alta',
      'matrimonio',
      '2027-03-20',
      '13:00 a 01:00 hrs',
      'Yumbel',
      'Granja Matilde',
      'Parcela / Aire libre',
      120,
      'matrimonios_cl',
      ARRAY['Buffet del Asador', 'Cordero al palo', 'Cóctel Extendido', 'Servicio de Barra'],
      ARRAY['Producción Integral', 'Mobiliario'],
      ${breakdown.total},
      now() + interval '10 days',
      'Ejemplo completo que demuestra todos los campos y módulos. Elimínalo cuando ya aprendas a usar la intranet.',
      true,
      ${createdByUserId}
    )
    RETURNING id
  `;
  const dealId = Number(deal.id);

  // Ensure unique folio even if an old demo quote was edited
  let quoteNumber = "FDP-DEMO-001";
  const hit = await sql`
    SELECT id FROM quotes WHERE quote_number = ${quoteNumber} LIMIT 1
  `;
  if (hit.length > 0) {
    quoteNumber = `FDP-DEMO-${Date.now().toString(36).toUpperCase()}`;
    doc.meta.quoteId = quoteNumber;
  }

  const [quote] = await sql`
    INSERT INTO quotes (
      quote_number, version, client_id, deal_id, status, format,
      event_title, client_name, event_date, pax, location,
      neto_clp, iva_clp, total_clp, price_per_pax_clp, include_iva,
      meat_total_kg, total_bocados, total_staff, document_json,
      sent_at, approved_at, is_demo, created_by_user_id
    )
    VALUES (
      ${quoteNumber},
      1,
      ${clientId},
      ${dealId},
      'aprobada',
      ${doc.format},
      ${doc.event.eventTitle},
      ${doc.event.clientName},
      ${doc.event.date},
      ${doc.event.pax},
      ${doc.event.location},
      ${breakdown.neto},
      ${breakdown.iva},
      ${breakdown.total},
      ${breakdown.pricePerPax},
      ${doc.commercial.includeIva},
      ${breakdown.meatTotalKg},
      ${breakdown.totalBocados},
      ${breakdown.totalStaff},
      ${JSON.stringify(doc)}::jsonb,
      now() - interval '9 days',
      now() - interval '4 days',
      true,
      ${createdByUserId}
    )
    RETURNING id
  `;
  const quoteId = Number(quote.id);

  for (const inst of breakdown.installments) {
    const isPaid = inst.index === 1;
    const dueDate =
      inst.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(inst.dueDate)
        ? inst.dueDate
        : isPaid
        ? new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10)
        : inst.index === 2
        ? new Date(Date.now() + 26 * 86400000).toISOString().slice(0, 10)
        : "2027-03-05";

    await sql`
      INSERT INTO payments (
        deal_id, quote_id, label, percentage, amount_clp, due_date, paid_at,
        status, payment_method, reference, notes, is_demo
      )
      VALUES (
        ${dealId},
        ${quoteId},
        ${`Cuota ${inst.index} - ${inst.dueLabel} (${inst.percentage}%)`},
        ${inst.percentage},
        ${inst.amount},
        ${dueDate},
        ${isPaid ? new Date(Date.now() - 4 * 86400000).toISOString() : null},
        ${isPaid ? "pagado" : "pendiente"},
        'transferencia',
        ${isPaid ? "TEF-DEMO-01" : ""},
        ${isPaid ? "Abono de ejemplo registrado" : "Cuota pendiente de ejemplo"},
        true
      )
    `;
  }

  await sql`
    INSERT INTO activities (
      deal_id, client_id, quote_id, type, title, body, due_at, completed_at, is_demo, created_by_user_id
    )
    VALUES
      (${dealId}, ${clientId}, ${quoteId}, 'sistema', 'Propuesta FDP-DEMO-001 aprobada', 'Ejemplo completo cargado con menú, adicionales, ítem a medida, campos indexables, sección PDF y descuento Matrimonios.cl.', NULL, NULL, true, ${createdByUserId}),
      (${dealId}, ${clientId}, ${quoteId}, 'whatsapp', 'Confirmación de invitados y alergias', 'Los novios confirmaron 8 invitados vegetarianos, 2 celíacos y 10 menús infantiles.', NULL, now() - interval '3 days', true, ${createdByUserId}),
      (${dealId}, ${clientId}, ${quoteId}, 'degustacion', 'Coordinar degustación de cortes y cordero al palo', 'Agendar visita al quincho para validar punto de cocción y guarniciones.', now() + interval '10 days', NULL, true, ${createdByUserId}),
      (${dealId}, ${clientId}, ${quoteId}, 'tarea', 'Recordar segundo abono (30%)', 'Enviar comprobante de avance y recordar vencimiento de Cuota 2.', now() + interval '20 days', NULL, true, ${createdByUserId})
  `;

  return { clientId, dealId, quoteId };
}

export async function clearDemoData(sql: SqlClient): Promise<{
  clients: number;
  deals: number;
  quotes: number;
  payments: number;
  activities: number;
}> {
  const delActivities = await sql`DELETE FROM activities WHERE is_demo = true RETURNING id`;
  const delPayments = await sql`DELETE FROM payments WHERE is_demo = true RETURNING id`;
  const delQuotes = await sql`DELETE FROM quotes WHERE is_demo = true RETURNING id`;
  const delDeals = await sql`DELETE FROM deals WHERE is_demo = true RETURNING id`;
  const delClients = await sql`DELETE FROM clients WHERE is_demo = true RETURNING id`;

  return {
    quotes: delQuotes.length,
    payments: delPayments.length,
    activities: delActivities.length,
    deals: delDeals.length,
    clients: delClients.length,
  };
}
