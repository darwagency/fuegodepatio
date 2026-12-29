import {
  EXTRAS_MAP,
  FORMAT_CATALOG,
  VENUES_CATALOG,
} from "./catalog";
import type {
  PaymentInstallment,
  PricingConfig,
  QuoteBreakdown,
  QuoteDocumentV1,
  QuoteFormat,
  QuoteLineCategory,
  QuoteLineItem,
  QuoteStaffing,
  QuoteVenueSelection,
  VenuePriceResult,
} from "./types";

function roundClp(value: number): number {
  return Math.round(Number.isFinite(value) ? value : 0);
}

export function calculateScaleFactor(
  pax: number,
  format: QuoteFormat,
  pricing: PricingConfig
): { factor: number; label: string } {
  if (format === "libre") {
    return { factor: 1, label: "Libre (sin escala automática)" };
  }
  if (format === "coctel_malon") {
    return { factor: 1, label: "Tarifa unitaria por bocado" };
  }

  if (
    pricing.scaleOverride !== null &&
    Number.isFinite(pricing.scaleOverride) &&
    pricing.scaleOverride > 0
  ) {
    return {
      factor: pricing.scaleOverride,
      label: `Override manual (×${pricing.scaleOverride.toFixed(2)})`,
    };
  }

  const safePax = Math.max(1, Math.round(pax));
  const tier = pricing.scaleTiers.find(
    (t) => safePax >= t.minPax && safePax <= t.maxPax
  );
  if (tier) {
    return { factor: tier.factor, label: tier.label };
  }

  return { factor: 1, label: "Estándar" };
}

export function calculateSuggestedStaffing(
  doc: QuoteDocumentV1
): Omit<QuoteStaffing, "autoCalculate"> {
  const pax = Math.max(1, Math.round(doc.event.pax));
  const { format, menu } = doc;

  if (format === "libre" && menu.selectedCuts.length === 0 && menu.corderoCount === 0 && !menu.cocktail.enabled && menu.drinks.mode === "cliente") {
    return {
      chefAsador: 0,
      cocineros: 0,
      copero: 0,
      garzones: 0,
      barman: 0,
      ayudanteBarman: 0,
      encargadoSalon: 0,
    };
  }

  const chefAsador =
    format === "coctel_malon"
      ? 1
      : pax >= 90 || menu.corderoCount >= 2
      ? 2
      : 1;

  const cocineros =
    format === "coctel_malon"
      ? Math.max(2, Math.ceil(pax / 40))
      : Math.max(
          2,
          Math.round(pax / 25) +
            (format === "buffet_asador" && menu.cocktail.enabled && pax >= 60
              ? 1
              : 0)
        );

  const copero = 1;

  const garzones =
    format === "piqueo_parrilla" && !menu.cocktail.enabled && pax <= 35
      ? 0
      : Math.max(2, Math.ceil(pax / 16));

  const barman =
    menu.drinks.mode === "barra_completa" ||
    menu.drinks.mode === "solo_servicio"
      ? 1
      : 0;

  const ayudanteBarman =
    menu.drinks.mode === "barra_completa" && pax >= 100 ? 1 : 0;

  const encargadoSalon =
    format === "buffet_asador" || pax >= 70 ? 1 : 0;

  return {
    chefAsador,
    cocineros,
    copero,
    garzones,
    barman,
    ayudanteBarman,
    encargadoSalon,
  };
}

export function calculateVenuePrice(
  venueSel: QuoteVenueSelection,
  pax: number
): VenuePriceResult {
  const safePax = Math.max(1, Math.round(pax));
  const venue = VENUES_CATALOG.find((v) => v.id === venueSel.venueId);

  if (!venue || venue.id === "none") {
    return { price: 0, label: "Recinto propio / Sin venue", note: "" };
  }

  let autoPrice = 0;
  let note = venue.location;
  let warning: string | undefined;

  switch (venue.id) {
    case "granja_matilde":
      autoPrice = 850000;
      note = "Yumbel · Incluye carpa, quincho, baños, cabaña y viña.";
      if (safePax < 60) {
        warning = "Granja Matilde: menos de 60 PAX requiere consultar tarifa especial.";
      }
      break;

    case "club_militar": {
      const highTier = safePax > 50;
      if (safePax > 120) {
        warning = "Club Militar: capacidad máxima de referencia es 120 PAX.";
      }
      if (venueSel.optionId === "terraza") {
        autoPrice = highTier ? 420000 : 300000;
      } else if (venueSel.optionId === "salon_terraza") {
        autoPrice = highTier ? 1000000 : 600000;
      } else {
        autoPrice = highTier ? 580000 : 300000;
      }
      note = `San Pedro de la Paz · Tramo ${highTier ? "51–120 PAX" : "1–50 PAX"}.`;
      break;
    }

    case "espacio_namaste":
      if (safePax <= 50) autoPrice = 450000;
      else if (safePax <= 60) autoPrice = 480000;
      else if (safePax <= 70) autoPrice = 560000;
      else if (safePax <= 80) autoPrice = 640000;
      else if (safePax <= 100) autoPrice = 800000;
      else autoPrice = 800000 + (safePax - 100) * 8000;
      note =
        safePax > 100
          ? `Chacay, Santa Juana · $800.000 base + ${safePax - 100} PAX adic. × $8.000.`
          : "Chacay, Santa Juana · Tarifa según tramo de invitados.";
      break;

    case "casa_canto_rio":
      if (safePax <= 50) autoPrice = 750000;
      else if (safePax <= 60) autoPrice = 900000;
      else autoPrice = 1050000;
      note = "San Pedro · Garantía reembolsable adicional: $50.000.";
      if (safePax > 70) {
        warning = "Casa Canto Río: capacidad máxima es 70 PAX.";
      }
      break;

    case "membrillar": {
      const rate = venueSel.optionId === "temp_alta" ? 20000 : 18000;
      autoPrice = rate * safePax;
      note = `Santa Juana · ${venueSel.optionId === "temp_alta" ? "Temp. Alta" : "Temp. Baja"} ($${rate.toLocaleString("es-CL")}/PAX).`;
      break;
    }

    case "anylu": {
      const rate = venueSel.optionId === "dia_y_noche" ? 14000 : 12000;
      autoPrice = rate * safePax;
      note = `Santa Juana · ${venueSel.optionId === "dia_y_noche" ? "Día y noche" : "Solo día"} ($${rate.toLocaleString("es-CL")}/PAX).`;
      if (safePax > 80) {
        warning = "Centro Anylu: capacidad máxima es 80 PAX.";
      }
      break;
    }

    default:
      autoPrice = 0;
  }

  const finalPrice =
    venueSel.customPrice !== null &&
    Number.isFinite(venueSel.customPrice) &&
    venueSel.customPrice >= 0
      ? roundClp(venueSel.customPrice)
      : autoPrice;

  const option = venue.options.find((o) => o.id === venueSel.optionId);
  const label =
    option && venue.options.length > 1
      ? `${venue.name} (${option.label})`
      : venue.name;

  if (venueSel.customPrice !== null) {
    note = `${note} Precio ajustado manualmente.`;
  }

  return { price: finalPrice, label, note, warning };
}

function addDays(dateStr: string, days: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 10);
}

function computeInstallments(
  total: number,
  schedule: [number, number, number],
  eventDate: string
): PaymentInstallment[] {
  const safeSchedule: [number, number, number] = [
    Math.max(0, Number(schedule[0]) || 0),
    Math.max(0, Number(schedule[1]) || 0),
    Math.max(0, Number(schedule[2]) || 0),
  ];
  const todayStr = new Date().toISOString().slice(0, 10);
  const secondDue = addDays(todayStr, 30);
  const finalDue = addDays(eventDate, -15);

  const meta = [
    {
      label: "1er Abono (Reserva no reembolsable)",
      dueLabel: "Al confirmar fecha y congelar valor",
      dueDate: todayStr,
    },
    {
      label: "2do Abono",
      dueLabel: "30 días posteriores al 1er abono",
      dueDate: secondDue,
    },
    {
      label: "Saldo final",
      dueLabel: "15 días previos al evento",
      dueDate: finalDue,
    },
  ];

  const active = safeSchedule
    .map((percentage, idx) => ({ percentage, ...meta[idx] }))
    .filter((entry) => entry.percentage > 0);

  if (active.length === 0) {
    return [
      {
        index: 1,
        label: "Pago único",
        percentage: 100,
        amount: total,
        dueLabel: "Al confirmar fecha",
        dueDate: todayStr,
      },
    ];
  }

  const sum = active.reduce((acc, item) => acc + item.percentage, 0) || 100;
  let remaining = total;

  return active.map((entry, i) => {
    const isLast = i === active.length - 1;
    const amount = isLast ? Math.max(0, remaining) : roundClp((total * entry.percentage) / sum);
    remaining -= amount;
    return {
      index: i + 1,
      label: active.length === 1 ? "Pago único" : active.length === 2 && i === 1 ? "Saldo final" : entry.label,
      percentage: entry.percentage,
      amount,
      dueLabel: active.length === 2 && i === 1 ? "15 días previos al evento" : entry.dueLabel,
      dueDate: active.length === 2 && i === 1 ? finalDue : entry.dueDate,
    };
  });
}

export function calculateQuote(doc: QuoteDocumentV1): QuoteBreakdown {
  const pax = Math.max(1, Math.round(Number(doc.event.pax) || 1));
  const { pricing, menu, format } = doc;
  const formatDef = FORMAT_CATALOG.find((f) => f.id === format) ?? FORMAT_CATALOG[0];
  const { factor: scaleFactor, label: scaleLabel } = calculateScaleFactor(pax, format, pricing);

  const lines: QuoteLineItem[] = [];
  const warnings: string[] = [];

  // 1. Base format line (skipped for coctel_malon and libre)
  if (format !== "coctel_malon" && format !== "libre") {
    const rawBase = pricing.basePricePerPax[format] || 0;
    const scaledUnit = roundClp(rawBase * scaleFactor);
    const scaleNote =
      scaleFactor !== 1 ? ` · Escala ×${scaleFactor.toFixed(2)} (${scaleLabel})` : "";
    const detail =
      format === "buffet_asador"
        ? `Cortes a las brasas (${menu.meatFixedTotalKg ? `${menu.meatFixedTotalKg} kg fijos` : `${menu.meatGramsPerPax} g/PAX`}), ${menu.hotSides.length} calientes, ${menu.coldSides.length} ensaladas y vajillería base${scaleNote}`
        : `Cortes a las brasas (${menu.meatFixedTotalKg ? `${menu.meatFixedTotalKg} kg fijos` : `${menu.meatGramsPerPax} g/PAX`})${menu.mesonCampestre ? " + Mesón Campestre 'Con Todo'" : ""}${scaleNote}`;

    lines.push({
      id: "base_format",
      category: "gastronomia",
      label: formatDef.name,
      detail,
      qty: pax,
      unitLabel: "PAX",
      unitPrice: scaledUnit,
      subtotal: scaledUnit * pax,
    });
  }

  // 2. Cocktail / Bocados
  const cocktailEnabled = format === "coctel_malon" || menu.cocktail.enabled;
  const totalBocados = cocktailEnabled
    ? menu.cocktail.mode === "fixed_total"
      ? Math.max(0, Math.round(menu.cocktail.fixedTotalBocados))
      : Math.max(0, Math.round(menu.cocktail.bocadosPerPax * pax))
    : 0;

  if (cocktailEnabled && totalBocados > 0) {
    const selectedCount =
      menu.cocktail.selectedItems.length +
      (menu.cocktail.customItems?.length ?? 0);
    const detailParts = [
      menu.cocktail.mode === "fixed_total"
        ? "Modalidad total fijo (Malón)"
        : `${menu.cocktail.bocadosPerPax} bocados por persona`,
    ];
    if (selectedCount > 0) {
      detailParts.push(`${selectedCount} variedades elegidas`);
    }
    lines.push({
      id: "cocktail_bocados",
      category: "gastronomia",
      label: format === "coctel_malon" ? "Cóctel Malón (bocados)" : "Recepción y Cóctel (bocados)",
      detail: detailParts.join(" · "),
      qty: totalBocados,
      unitLabel: "bocados",
      unitPrice: roundClp(pricing.bocadoUnitPrice),
      subtotal: roundClp(totalBocados * pricing.bocadoUnitPrice),
    });

    if (format === "coctel_malon" && totalBocados < 500) {
      warnings.push("Cóctel Malón: el pedido mínimo recomendado es de 500 bocados.");
    }
    if (selectedCount > 0 && totalBocados / selectedCount < 40 && format === "coctel_malon") {
      warnings.push("Cóctel Malón: se sugiere un mínimo de 40 unidades por variedad elegida.");
    }
  }

  // 3. Estación Mediterránea
  if (menu.mediterranea) {
    lines.push({
      id: "mediterranea",
      category: "gastronomia",
      label: "Estación Mediterránea",
      detail: "Quesos, embutidos, frutas, frutos secos, grisinis y dips",
      qty: pax,
      unitLabel: "PAX",
      unitPrice: roundClp(pricing.mediterraneaPerPax),
      subtotal: roundClp(pricing.mediterraneaPerPax * pax),
    });
  }

  // 4. Cordero al Palo
  const corderoCount = Math.max(0, Math.round(menu.corderoCount));
  const corderoTotalKg = corderoCount * 15;
  if (corderoCount > 0) {
    lines.push({
      id: "cordero_al_palo",
      category: "gastronomia",
      label: "Cordero al Palo (15 kg aprox. c/u)",
      detail: "Raza Texel o Suffolk asado lentamente a la leña nativa",
      qty: corderoCount,
      unitLabel: corderoCount === 1 ? "cordero" : "corderos",
      unitPrice: roundClp(pricing.corderoUnitPrice),
      subtotal: roundClp(corderoCount * pricing.corderoUnitPrice),
    });
  }

  // 5. Postres
  if (menu.desserts.enabled) {
    const varText =
      menu.desserts.selectedItems.length > 0
        ? `${menu.desserts.selectedItems.length} variedades (${menu.desserts.unitsPerPax} u./PAX)`
        : `${menu.desserts.unitsPerPax} mini postres por persona`;
    lines.push({
      id: "postres",
      category: "gastronomia",
      label: "Mesa Dulce / Postres",
      detail: varText,
      qty: pax,
      unitLabel: "PAX",
      unitPrice: roundClp(pricing.postresPerPax),
      subtotal: roundClp(pricing.postresPerPax * pax),
    });
  }

  // 6. Café / Té
  if (menu.coffeeStation) {
    lines.push({
      id: "cafe_te",
      category: "gastronomia",
      label: "Estación de Café, Té e Infusiones",
      detail: "Café de grano, té e infusiones continuas",
      qty: pax,
      unitLabel: "PAX",
      unitPrice: roundClp(pricing.cafePerPax),
      subtotal: roundClp(pricing.cafePerPax * pax),
    });
  }

  // 7. Trasnoche / Bajón
  if (menu.trasnoche.enabled) {
    const detail =
      menu.trasnoche.items.length > 0
        ? menu.trasnoche.items.map((i) => i.split(" (")[0]).join(", ")
        : "Tapaditos enjundiosos, papas fritas y consomé";
    lines.push({
      id: "trasnoche",
      category: "gastronomia",
      label: "Trasnoche / Bajón",
      detail,
      qty: pax,
      unitLabel: "PAX",
      unitPrice: roundClp(pricing.trasnochePerPax),
      subtotal: roundClp(pricing.trasnochePerPax * pax),
    });
  }

  // 8. Drinks / Mocktails / Barra
  if (menu.drinks.mocktails) {
    lines.push({
      id: "mocktails",
      category: "bebestibles",
      label: "Barra de Mocktails (Sin Alcohol)",
      detail: "Mojito Virgen, Piña Colada Virgen y Mango Picante",
      qty: pax,
      unitLabel: "PAX",
      unitPrice: roundClp(pricing.mocktailsPerPax),
      subtotal: roundClp(pricing.mocktailsPerPax * pax),
    });
  }

  if (menu.drinks.mode === "solo_servicio") {
    lines.push({
      id: "barra_servicio",
      category: "bebestibles",
      label: "Servicio de Barra (Solo montaje y barman)",
      detail: "Mobiliario de barra + barman. Bebestibles proveídos por el cliente.",
      qty: 1,
      unitLabel: "servicio",
      unitPrice: roundClp(pricing.barraSoloServicioFixed),
      subtotal: roundClp(pricing.barraSoloServicioFixed),
    });
  } else if (menu.drinks.mode === "barra_completa") {
    lines.push({
      id: "barra_servicio",
      category: "bebestibles",
      label: "Servicio de Barra (Montaje y barman)",
      detail: "Mobiliario de barra Fuego de Patio + personal barman.",
      qty: 1,
      unitLabel: "servicio",
      unitPrice: roundClp(pricing.barraSoloServicioFixed),
      subtotal: roundClp(pricing.barraSoloServicioFixed),
    });
    const spiritsNote =
      menu.drinks.selectedSpirits.length > 0
        ? `Destilados: ${menu.drinks.selectedSpirits.join(", ")}`
        : "Destilados a elección";
    lines.push({
      id: "barra_bebestibles",
      category: "bebestibles",
      label: "Aperitivo y Barra Completa (Insumos)",
      detail: `Pisco sour, Ramazzotti, espumante, cerveza, bebidas, jugos · ${spiritsNote}`,
      qty: pax,
      unitLabel: "PAX",
      unitPrice: roundClp(pricing.aperitivoBarraPerPax),
      subtotal: roundClp(pricing.aperitivoBarraPerPax * pax),
    });
  }

  // 9. Tableware upgrade (avoid double charge on buffet_asador)
  if (menu.tableware === "vajilla_completa" && !formatDef.includesTablewareInBase) {
    lines.push({
      id: "vajilla_completa",
      category: "montaje",
      label: "Upgrade Vajilla Completa y Cristalería",
      detail: "Vajillería, cubertería, cristalería y mantelería en vez de desechables",
      qty: pax,
      unitLabel: "PAX",
      unitPrice: roundClp(pricing.vajillaCompletaPerPax),
      subtotal: roundClp(pricing.vajillaCompletaPerPax * pax),
    });
  }

  // 10. Dining Furniture
  if (menu.diningFurniture) {
    lines.push({
      id: "mobiliario_comedor",
      category: "montaje",
      label: "Mobiliario de Comedor",
      detail: "Mesones rústicos o redondos c/ mantel, sillas Crossback o Chiavari y guirnaldas LED",
      qty: pax,
      unitLabel: "PAX",
      unitPrice: roundClp(pricing.mobiliarioComedorPerPax),
      subtotal: roundClp(pricing.mobiliarioComedorPerPax * pax),
    });
  }

  // 11. Extras catalog
  for (const extraSel of doc.extras) {
    if (!extraSel.qty || extraSel.qty <= 0) continue;
    const item = EXTRAS_MAP.get(extraSel.id);
    if (!item) continue;
    const unitPrice =
      extraSel.customUnitPrice !== undefined &&
      Number.isFinite(extraSel.customUnitPrice) &&
      extraSel.customUnitPrice >= 0
        ? roundClp(extraSel.customUnitPrice)
        : item.unitPrice;
    lines.push({
      id: `extra_${item.id}`,
      category: "adicionales",
      label: item.name,
      detail: item.detail,
      qty: Math.round(extraSel.qty),
      unitLabel: item.unitLabel,
      unitPrice,
      subtotal: roundClp(Math.round(extraSel.qty) * unitPrice),
    });
  }

  // 12. Venue
  const venueResult = calculateVenuePrice(doc.venue, pax);
  if (venueResult.warning) {
    warnings.push(venueResult.warning);
  }
  if (doc.venue.venueId !== "none" && venueResult.price > 0) {
    lines.push({
      id: "venue",
      category: "venue",
      label: `Centro de Eventos: ${venueResult.label}`,
      detail: venueResult.note,
      qty: 1,
      unitLabel: "arriendo",
      unitPrice: venueResult.price,
      subtotal: venueResult.price,
    });
  }

  // 13. Logistics / Travel fee
  const travelFee = Math.max(0, roundClp(doc.logistics.travelFee || 0));
  if (travelFee > 0) {
    lines.push({
      id: "traslado",
      category: "logistica",
      label: "Recargo Traslado y Logística",
      detail:
        doc.logistics.travelNotes.trim() ||
        `Zona: ${doc.logistics.travelZone.replaceAll("_", " ")}`,
      qty: 1,
      unitLabel: "flete",
      unitPrice: travelFee,
      subtotal: travelFee,
    });
  }

  // 14. Flexible Custom Items — Pass 1: fixed & per_pax
  const activeCustomItems = doc.customItems.filter(
    (c) => c.enabled !== false && c.name.trim().length > 0
  );

  for (const custom of activeCustomItems) {
    if (custom.billingMode === "percent") continue;
    const isPerPax = custom.billingMode === "per_pax";
    const qty = isPerPax ? pax : Math.max(0, Number(custom.qty) || 0);
    if (qty <= 0) continue;
    const unitPrice = Math.max(0, roundClp(custom.unitPrice || 0));
    lines.push({
      id: `custom_${custom.id}`,
      category: custom.category || "adicionales",
      label: custom.name.trim(),
      detail:
        custom.detail?.trim() ||
        (isPerPax ? `Tarifa por persona (${pax} PAX)` : "Partida personalizada"),
      qty,
      unitLabel: isPerPax ? "PAX" : custom.unitLabel?.trim() || "u.",
      unitPrice,
      subtotal: roundClp(qty * unitPrice),
    });
  }

  // 15. Flexible Custom Items — Pass 2: percent over running subtotal of all preceding lines
  const baseForPercent = lines.reduce((acc, l) => acc + l.subtotal, 0);
  for (const custom of activeCustomItems) {
    if (custom.billingMode !== "percent") continue;
    const pct = Math.max(0, Number(custom.unitPrice) || 0);
    const amount = roundClp(baseForPercent * (pct / 100));
    lines.push({
      id: `custom_${custom.id}`,
      category: custom.category || "otros",
      label: custom.name.trim(),
      detail:
        custom.detail?.trim() ||
        `${pct}% sobre subtotal acumulado (${baseForPercent.toLocaleString("es-CL")})`,
      qty: pct,
      unitLabel: "%",
      unitPrice: baseForPercent,
      subtotal: amount,
    });
  }

  // Category totals
  const categoryTotals: Record<QuoteLineCategory, number> = {
    gastronomia: 0,
    bebestibles: 0,
    montaje: 0,
    adicionales: 0,
    venue: 0,
    logistica: 0,
    otros: 0,
  };
  for (const line of lines) {
    categoryTotals[line.category] += line.subtotal;
  }

  const subtotalBeforeDiscounts = lines.reduce((acc, l) => acc + l.subtotal, 0);

  // Discounts & adjustments
  const matrimoniosClActive =
    doc.commercial.matrimoniosClDiscount || doc.event.channel === "matrimonios_cl";
  const matrimoniosClDiscountAmount = matrimoniosClActive
    ? roundClp(subtotalBeforeDiscounts * 0.03)
    : 0;

  const afterChannel = subtotalBeforeDiscounts - matrimoniosClDiscountAmount;
  const extraDiscountAmount =
    doc.commercial.extraDiscountValue > 0
      ? doc.commercial.extraDiscountType === "percent"
        ? roundClp(
            (afterChannel *
              Math.min(100, Math.max(0, doc.commercial.extraDiscountValue))) /
              100
          )
        : Math.min(afterChannel, roundClp(doc.commercial.extraDiscountValue))
      : 0;

  const manualAdjustment = roundClp(doc.commercial.manualAdjustment || 0);
  const neto = Math.max(
    0,
    subtotalBeforeDiscounts -
      matrimoniosClDiscountAmount -
      extraDiscountAmount +
      manualAdjustment
  );
  const iva = doc.commercial.includeIva ? roundClp(neto * 0.19) : 0;
  const total = neto + iva;

  // Meat total kg
  const baseMeatKg =
    format === "coctel_malon" ||
    (format === "libre" &&
      menu.selectedCuts.length === 0 &&
      menu.meatFixedTotalKg === null)
      ? 0
      : menu.meatFixedTotalKg !== null &&
        Number.isFinite(menu.meatFixedTotalKg) &&
        menu.meatFixedTotalKg > 0
      ? Math.round(menu.meatFixedTotalKg * 10) / 10
      : Math.round(((pax * Math.max(0, menu.meatGramsPerPax)) / 1000) * 10) / 10;

  // Staffing
  const suggested = calculateSuggestedStaffing(doc);
  const activeStaffing = doc.staffing.autoCalculate
    ? suggested
    : {
        chefAsador: Math.max(0, Math.round(doc.staffing.chefAsador)),
        cocineros: Math.max(0, Math.round(doc.staffing.cocineros)),
        copero: Math.max(0, Math.round(doc.staffing.copero)),
        garzones: Math.max(0, Math.round(doc.staffing.garzones)),
        barman: Math.max(0, Math.round(doc.staffing.barman)),
        ayudanteBarman: Math.max(0, Math.round(doc.staffing.ayudanteBarman)),
        encargadoSalon: Math.max(0, Math.round(doc.staffing.encargadoSalon)),
      };
  const totalStaff =
    activeStaffing.chefAsador +
    activeStaffing.cocineros +
    activeStaffing.copero +
    activeStaffing.garzones +
    activeStaffing.barman +
    activeStaffing.ayudanteBarman +
    activeStaffing.encargadoSalon;

  // Warnings
  if (/^\d{4}-\d{2}-\d{2}$/.test(doc.event.date)) {
    const [y, m, d] = doc.event.date.split("-").map(Number);
    const eventMs = Date.UTC(y, m - 1, d);
    const now = new Date();
    const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const diffDays = Math.floor((eventMs - todayMs) / 86400000);
    if (diffDays < 0) {
      warnings.push("La fecha del evento ya pasó. Revisa el año antes de enviar.");
    } else if (diffDays < 90 && lines.length > 0) {
      warnings.push(
        `Faltan ${diffDays} días para el evento (la política estándar pide confirmar con mínimo 3 meses).`
      );
    }
  }

  const schedSum =
    (Number(doc.commercial.paymentSchedule[0]) || 0) +
    (Number(doc.commercial.paymentSchedule[1]) || 0) +
    (Number(doc.commercial.paymentSchedule[2]) || 0);
  if (schedSum !== 100) {
    warnings.push(
      `El plan de pagos suma ${schedSum}% (se prorrateará automáticamente al 100%).`
    );
  }

  // Dynamic Included / Not Included
  let includedList: string[] = [];
  let notIncludedList: string[] = [];

  if (doc.scope.mode === "custom_only") {
    includedList = doc.scope.customIncluded.filter((s) => s.trim().length > 0);
    notIncludedList = doc.scope.customNotIncluded.filter((s) => s.trim().length > 0);
  } else {
    if (totalStaff > 0) {
      includedList.push(
        `Equipo en terreno (${totalStaff} personas): ${[
          activeStaffing.chefAsador ? `${activeStaffing.chefAsador} chef asador` : "",
          activeStaffing.cocineros ? `${activeStaffing.cocineros} cocineros` : "",
          activeStaffing.copero ? `${activeStaffing.copero} copero` : "",
          activeStaffing.garzones ? `${activeStaffing.garzones} garzones` : "",
          activeStaffing.barman ? `${activeStaffing.barman} barman` : "",
          activeStaffing.ayudanteBarman ? `${activeStaffing.ayudanteBarman} ayudante barra` : "",
          activeStaffing.encargadoSalon ? `${activeStaffing.encargadoSalon} encargado salón` : "",
        ]
          .filter(Boolean)
          .join(", ")} + carga/descarga.`
      );
    }

    const isEmptyLibre =
      format === "libre" &&
      menu.selectedCuts.length === 0 &&
      menu.corderoCount === 0 &&
      !cocktailEnabled &&
      menu.drinks.mode === "cliente" &&
      !menu.diningFurniture;

    if (!isEmptyLibre) {
      if (format !== "coctel_malon" && (format !== "libre" || menu.selectedCuts.length > 0 || menu.corderoCount > 0)) {
        includedList.push("Parrilla, jaula y cilindro, leña, carbón e insumos gastronómicos.");
      }
      includedList.push("Mesones rústicos de apoyo, decoración base de estaciones y reuniones de coordinación.");
      includedList.push("Transporte de personal e implementación del servicio.");

      const hasFullTableware =
        formatDef.includesTablewareInBase || menu.tableware === "vajilla_completa";
      if (hasFullTableware) {
        includedList.push("Vajillería, cubertería, cristalería y mantelería de estaciones/servicio.");
      } else {
        includedList.push("Platos y cubiertos desechables amigables con el medio ambiente.");
        notIncludedList.push("Vajillería, cubertería y cristalería tradicional.");
      }

      if (menu.diningFurniture) {
        includedList.push("Mobiliario comedor (mesones/mesas, sillas Crossback o Chiavari) y guirnaldas LED.");
      } else {
        notIncludedList.push("Mobiliario de salón (mesas y sillas de comedor).");
      }

      if (menu.drinks.mode === "barra_completa") {
        includedList.push("Mobiliario de barra Fuego de Patio, barman e insumos de aperitivo y barra.");
      } else if (menu.drinks.mode === "solo_servicio") {
        includedList.push("Mobiliario de barra Fuego de Patio y atención con barman.");
        notIncludedList.push("Bebestibles de aperitivo y licores de barra (proveídos por el cliente).");
      } else {
        notIncludedList.push("Bebestibles alcohólicos, bebidas y servicio de barra.");
      }

      if (doc.venue.venueId === "none") {
        notIncludedList.push("Arriendo de salón o centro de eventos.");
      } else {
        includedList.push(`Arriendo de recinto asociado: ${venueResult.label}.`);
      }

      const hasAudioPack = doc.extras.some(
        (e) => e.qty > 0 && e.id.startsWith("pack_fiesta_")
      );
      if (!hasAudioPack) {
        notIncludedList.push("DJ, amplificación e iluminación de pista.");
      }

      const hasCarpa = doc.extras.some(
        (e) => e.qty > 0 && e.id.startsWith("carpa_")
      );
      if (!hasCarpa && doc.venue.venueId !== "granja_matilde") {
        notIncludedList.push("Carpas estructurales o cobertura exterior.");
      }

      notIncludedList.push("Torta de celebración, fotografía y decoración general del salón.");
    } else if (doc.venue.venueId !== "none") {
      includedList.push(`Arriendo de recinto asociado: ${venueResult.label}.`);
    }

    if (doc.scope.customIncluded.length > 0) {
      includedList.push(...doc.scope.customIncluded.filter((s) => s.trim().length > 0));
    }
    if (doc.scope.customNotIncluded.length > 0) {
      notIncludedList.push(...doc.scope.customNotIncluded.filter((s) => s.trim().length > 0));
    }
  }

  return {
    lines,
    categoryTotals,
    scaleFactor,
    scaleLabel,
    subtotalBeforeDiscounts,
    matrimoniosClDiscountAmount,
    extraDiscountAmount,
    manualAdjustment,
    neto,
    iva,
    total,
    pricePerPax: roundClp(neto / pax),
    totalPerPax: roundClp(total / pax),
    meatTotalKg: baseMeatKg,
    corderoTotalKg,
    totalBocados,
    staffing: activeStaffing,
    totalStaff,
    installments: computeInstallments(
      total,
      doc.commercial.paymentSchedule,
      doc.event.date
    ),
    includedList,
    notIncludedList,
    warnings,
    venueResult,
  };
}
