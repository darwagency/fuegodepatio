import {
  COCKTAIL_CATEGORIES,
  COCKTAIL_ITEM_MAP,
  FORMAT_CATALOG,
  MEDITERRANEA_DESCRIPTION,
  MESON_CAMPESTRE_DESCRIPTION,
  MOCKTAILS_DESCRIPTION,
  STANDARD_COMMERCIAL_TERMS,
} from "./catalog";
import { buildQuoteFilename, formatClp, formatDateEs } from "./schema";
import type { QuoteBreakdown, QuoteDocumentV1 } from "./types";

const CHARCOAL: [number, number, number] = [45, 32, 23];
const GOLD: [number, number, number] = [222, 170, 79];
const CREAM: [number, number, number] = [250, 243, 224];
const MUTED: [number, number, number] = [104, 88, 74];
const LIGHT_BORDER: [number, number, number] = [224, 212, 192];

function pdfSafe(input: string): string {
  return input
    .replace(/[—–]/g, "-")
    .replace(/→/g, "->")
    .replace(/×/g, "x")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/✓/g, "Si")
    .replace(/•/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "");
}

async function fetchResizedLogoDataUrl(url: string, maxWidth = 480): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const rawUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
    if (!rawUrl || typeof window === "undefined" || typeof document === "undefined") {
      return rawUrl;
    }

    return await new Promise<string>((resolve) => {
      const img = new window.Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxWidth / (img.naturalWidth || maxWidth));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/png"));
        } catch {
          resolve(rawUrl);
        }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    });
  } catch {
    return null;
  }
}

export async function exportQuoteToPdf(
  doc: QuoteDocumentV1,
  breakdown: QuoteBreakdown
): Promise<string> {
  const [{ jsPDF }, autoTableModule, logoDataUrl] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    fetchResizedLogoDataUrl("/brand/logo-claro.png"),
  ]);

  const autoTable = autoTableModule.default;
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const getFinalY = (fallback: number): number => {
    const last = (pdf as unknown as { lastAutoTable?: { finalY?: number } })
      .lastAutoTable;
    return last?.finalY ?? fallback;
  };

  const ensureSpace = (y: number, needed: number): number => {
    if (y + needed > pageHeight - 18) {
      pdf.addPage();
      return 18;
    }
    return y;
  };

  const drawSectionTitle = (title: string, y: number): number => {
    const safeY = ensureSpace(y, 16);
    pdf.setFillColor(...GOLD);
    pdf.rect(margin, safeY, 2.5, 5.5, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.setTextColor(...CHARCOAL);
    pdf.text(pdfSafe(title.toUpperCase()), margin + 5, safeY + 4.3);
    pdf.setDrawColor(...LIGHT_BORDER);
    pdf.setLineWidth(0.3);
    pdf.line(margin, safeY + 7.2, pageWidth - margin, safeY + 7.2);
    return safeY + 10.5;
  };

  // 1. Header Banner
  pdf.setFillColor(...CHARCOAL);
  pdf.rect(0, 0, pageWidth, 38, "F");
  pdf.setFillColor(...GOLD);
  pdf.rect(0, 38, pageWidth, 1.5, "F");

  if (logoDataUrl) {
    // logo-claro.png is 3544x1878 (~1.887 aspect ratio)
    const logoH = 22;
    const logoW = logoH * (3544 / 1878);
    pdf.addImage(logoDataUrl, "PNG", margin, 8, logoW, logoH, "fdp-logo", "FAST");
  } else {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(20);
    pdf.setTextColor(...CREAM);
    pdf.text("FUEGO DE PATIO", margin, 19);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    pdf.setTextColor(...GOLD);
    pdf.text("BANQUETERIA & EVENTOS A LAS BRASAS", margin, 25);
  }

  // Right-aligned metadata
  const todayStr = formatDateEs(new Date().toISOString().slice(0, 10));
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(...GOLD);
  pdf.text("COTIZACION DE SERVICIO", pageWidth - margin, 12, { align: "right" });
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.setTextColor(...CREAM);
  pdf.text(
    pdfSafe(`${doc.meta.quoteId || "FDP"}  |  v${doc.meta.version}`),
    pageWidth - margin,
    18.5,
    { align: "right" }
  );
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(235, 225, 205);
  pdf.text(pdfSafe(`Emision: ${todayStr}`), pageWidth - margin, 24.5, {
    align: "right",
  });
  pdf.text(
    pdfSafe(`Validez: ${doc.commercial.validityDays} dias corridos`),
    pageWidth - margin,
    29.5,
    { align: "right" }
  );

  // Proposal Headline
  let y = 48;
  const formatDef =
    FORMAT_CATALOG.find((f) => f.id === doc.format) ?? FORMAT_CATALOG[0];
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  pdf.setTextColor(...CHARCOAL);
  const headline =
    doc.event.eventTitle ||
    doc.event.clientName ||
    `Propuesta ${formatDef.name}`;
  pdf.text(pdfSafe(headline), margin, y);
  y += 5.5;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9.5);
  pdf.setTextColor(...MUTED);
  pdf.text(
    pdfSafe(
      `${formatDef.name}  |  ${doc.event.pax} invitados (PAX)  |  Temporada ${doc.event.season || "2026-2027"}`
    ),
    margin,
    y
  );
  y += 7;

  // 2. Event Details Table
  y = drawSectionTitle("1. Antecedentes del Evento", y);
  const channelLabel =
    doc.event.channel === "matrimonios_cl"
      ? "Matrimonios.cl (-3% dscto.)"
      : "Contacto Directo";
  const eventRows = [
    [
      "Cliente",
      pdfSafe(doc.event.clientName || "Por confirmar"),
      "Fecha del Evento",
      pdfSafe(formatDateEs(doc.event.date)),
    ],
    [
      "Tipo de Evento",
      pdfSafe(doc.event.eventType.charAt(0).toUpperCase() + doc.event.eventType.slice(1)),
      "Horario",
      pdfSafe(doc.event.timeRange || "Por confirmar"),
    ],
    [
      "Ubicacion / Comuna",
      pdfSafe(doc.event.location || "Por confirmar"),
      "Invitados (PAX)",
      `${doc.event.pax} personas`,
    ],
    [
      "Contacto",
      pdfSafe([doc.event.contactPhone, doc.event.contactEmail].filter(Boolean).join(" | ") || "Por confirmar"),
      "Canal / Origen",
      pdfSafe(channelLabel),
    ],
  ];

  autoTable(pdf, {
    startY: y,
    margin: { left: margin, right: margin },
    body: eventRows,
    theme: "grid",
    styles: {
      fontSize: 8.5,
      cellPadding: 2.8,
      textColor: CHARCOAL,
      lineColor: LIGHT_BORDER,
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: CREAM, cellWidth: 32 },
      1: { cellWidth: contentWidth / 2 - 32 },
      2: { fontStyle: "bold", fillColor: CREAM, cellWidth: 32 },
      3: { cellWidth: contentWidth / 2 - 32 },
    },
  });
  y = getFinalY(y + 30) + 7;

  // 3. Propuesta Gastronomica
  y = drawSectionTitle("2. Propuesta Gastronomica", y);

  const gastronomyRows: Array<[string, string]> = [];

  if (doc.format === "coctel_malon" || doc.menu.cocktail.enabled) {
    const grouped = new Map<string, string[]>();
    for (const itemId of doc.menu.cocktail.selectedItems) {
      const info = COCKTAIL_ITEM_MAP.get(itemId);
      if (!info) continue;
      const arr = grouped.get(info.categoryLabel) ?? [];
      arr.push(info.name);
      grouped.set(info.categoryLabel, arr);
    }
    const orderedLines: string[] = [];
    for (const cat of COCKTAIL_CATEGORIES) {
      const items = grouped.get(cat.label);
      if (items && items.length > 0) {
        orderedLines.push(`${cat.label}: ${items.join("; ")}.`);
      }
    }
    const summaryHeader =
      doc.menu.cocktail.mode === "fixed_total"
        ? `Total fijo: ${breakdown.totalBocados} bocados.`
        : `${doc.menu.cocktail.bocadosPerPax} bocados por persona (${breakdown.totalBocados} unidades totales).`;
    gastronomyRows.push([
      doc.format === "coctel_malon" ? "Coctel Malon" : "Recepcion / Coctel",
      pdfSafe(
        orderedLines.length > 0
          ? `${summaryHeader}\n${orderedLines.join("\n")}`
          : `${summaryHeader}\nVariedades a eleccion de la carta de Fuego de Patio.`
      ),
    ]);
  }

  if (doc.menu.mediterranea) {
    gastronomyRows.push([
      "Estacion Mediterranea",
      pdfSafe(MEDITERRANEA_DESCRIPTION),
    ]);
  }

  if (doc.format !== "coctel_malon") {
    const meatLabel = doc.menu.meatFixedTotalKg
      ? `${breakdown.meatTotalKg} kg fijos totales`
      : `${doc.menu.meatGramsPerPax} g p/p (${breakdown.meatTotalKg} kg aprox.)`;
    const cutsText =
      doc.menu.selectedCuts.length > 0
        ? doc.menu.selectedCuts.join(" | ")
        : "Seleccion de cortes tradicionales a las brasas";
    const corderoText =
      doc.menu.corderoCount > 0
        ? `\n+ ${doc.menu.corderoCount} Cordero${doc.menu.corderoCount > 1 ? "s" : ""} al palo (~${breakdown.corderoTotalKg} kg, raza Texel o Suffolk a la lena).`
        : "";
    gastronomyRows.push([
      "A las Brasas",
      pdfSafe(`${meatLabel}: ${cutsText}.${corderoText}`),
    ]);

    if (doc.menu.mesonCampestre) {
      gastronomyRows.push([
        "Meson Campestre",
        pdfSafe(MESON_CAMPESTRE_DESCRIPTION),
      ]);
    }
    if (doc.menu.hotSides.length > 0) {
      gastronomyRows.push([
        "Guarniciones Calientes",
        pdfSafe(doc.menu.hotSides.join(" | ")),
      ]);
    }
    if (doc.menu.coldSides.length > 0) {
      gastronomyRows.push([
        "Ensaladas Frias",
        pdfSafe(doc.menu.coldSides.join(" | ")),
      ]);
    }
  }

  if (doc.menu.desserts.enabled) {
    const dText =
      doc.menu.desserts.selectedItems.length > 0
        ? `${doc.menu.desserts.unitsPerPax} u./PAX - ${doc.menu.desserts.selectedItems.join(", ")}.`
        : `${doc.menu.desserts.unitsPerPax} mini postres por persona a eleccion.`;
    gastronomyRows.push(["Mesa Dulce / Postres", pdfSafe(dText)]);
  }

  if (doc.menu.coffeeStation) {
    gastronomyRows.push([
      "Cafeteria",
      "Estacion continua de cafe de grano, te e infusiones.",
    ]);
  }

  const drinksParts: string[] = [];
  if (doc.menu.drinks.mocktails) {
    drinksParts.push(MOCKTAILS_DESCRIPTION);
  }
  if (doc.menu.drinks.mode === "barra_completa") {
    drinksParts.push(
      `Barra Fuego de Patio incluida (destilados: ${
        doc.menu.drinks.selectedSpirits.length > 0
          ? doc.menu.drinks.selectedSpirits.join(", ")
          : "a eleccion"
      }), cerveza, Ramazzotti, tinto de verano, bebidas y jugos.`
    );
  } else if (doc.menu.drinks.mode === "solo_servicio") {
    drinksParts.push(
      "Bebestibles proveidos por el cliente. Incluye mobiliario de barra y barman."
    );
  } else {
    drinksParts.push("Bebestibles proveidos por el cliente.");
  }
  if (doc.menu.drinks.notes) {
    drinksParts.push(doc.menu.drinks.notes);
  }
  gastronomyRows.push(["Bebestibles y Barra", pdfSafe(drinksParts.join("\n"))]);

  if (doc.menu.trasnoche.enabled) {
    gastronomyRows.push([
      "Trasnoche / Bajon",
      pdfSafe(
        doc.menu.trasnoche.items.length > 0
          ? doc.menu.trasnoche.items.join(" | ")
          : "Tapaditos enjundiosos, papas fritas y consome reponedor."
      ),
    ]);
  }

  autoTable(pdf, {
    startY: y,
    margin: { left: margin, right: margin },
    body: gastronomyRows,
    theme: "grid",
    styles: {
      fontSize: 8.2,
      cellPadding: 2.8,
      textColor: CHARCOAL,
      lineColor: LIGHT_BORDER,
      lineWidth: 0.25,
      valign: "top",
    },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: CREAM, cellWidth: 42 },
      1: { cellWidth: contentWidth - 42 },
    },
  });
  y = getFinalY(y + 40) + 7;

  // 4. Resumen Economico
  y = drawSectionTitle("3. Resumen Economico (CLP)", y);

  const econRows = breakdown.lines.map((line) => [
    pdfSafe(line.label),
    pdfSafe(line.detail),
    pdfSafe(`${line.qty} ${line.unitLabel}`),
    formatClp(line.unitPrice),
    formatClp(line.subtotal),
  ]);

  autoTable(pdf, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Item / Servicio", "Detalle", "Cant.", "Unit. Ref.", "Subtotal Neto"]],
    body: econRows,
    theme: "striped",
    headStyles: {
      fillColor: CHARCOAL,
      textColor: CREAM,
      fontSize: 8,
      fontStyle: "bold",
      cellPadding: 2.6,
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: CHARCOAL,
      lineColor: LIGHT_BORDER,
      lineWidth: 0.2,
      valign: "top",
    },
    alternateRowStyles: { fillColor: [252, 249, 241] },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 44 },
      1: { cellWidth: contentWidth - 44 - 22 - 22 - 26 },
      2: { halign: "center", cellWidth: 22 },
      3: { halign: "right", cellWidth: 22 },
      4: { halign: "right", fontStyle: "bold", cellWidth: 26 },
    },
  });
  y = getFinalY(y + 30) + 4;

  // Totals box
  const totalsRows: Array<[string, string]> = [
    ["Subtotal antes de descuentos", formatClp(breakdown.subtotalBeforeDiscounts)],
  ];
  if (breakdown.matrimoniosClDiscountAmount > 0) {
    totalsRows.push([
      "Descuento Matrimonios.cl (3%)",
      `-${formatClp(breakdown.matrimoniosClDiscountAmount)}`,
    ]);
  }
  if (breakdown.extraDiscountAmount > 0) {
    totalsRows.push([
      doc.commercial.extraDiscountType === "percent"
        ? `Descuento adicional (${doc.commercial.extraDiscountValue}%)`
        : "Descuento adicional",
      `-${formatClp(breakdown.extraDiscountAmount)}`,
    ]);
  }
  if (breakdown.manualAdjustment !== 0) {
    totalsRows.push([
      doc.commercial.manualAdjustmentReason
        ? `Ajuste manual (${pdfSafe(doc.commercial.manualAdjustmentReason)})`
        : "Ajuste manual",
      formatClp(breakdown.manualAdjustment),
    ]);
  }
  totalsRows.push(["TOTAL NETO", formatClp(breakdown.neto)]);
  if (doc.commercial.includeIva) {
    totalsRows.push(["IVA (19%)", formatClp(breakdown.iva)]);
    totalsRows.push(["TOTAL FINAL (CON IVA)", formatClp(breakdown.total)]);
  }
  totalsRows.push([
    `Valor referencia por persona (${doc.event.pax} PAX)`,
    `${formatClp(doc.commercial.includeIva ? breakdown.totalPerPax : breakdown.pricePerPax)} / PAX`,
  ]);

  const totalsWidth = 104;
  y = ensureSpace(y, totalsRows.length * 7 + 8);
  autoTable(pdf, {
    startY: y,
    margin: { left: pageWidth - margin - totalsWidth, right: margin },
    tableWidth: totalsWidth,
    body: totalsRows,
    theme: "grid",
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: CHARCOAL,
      lineColor: LIGHT_BORDER,
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { cellWidth: totalsWidth - 34, fontStyle: "bold" },
      1: { cellWidth: 34, halign: "right", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      const label = Array.isArray(data.row.raw) ? String(data.row.raw[0] ?? "") : "";
      if (label === "TOTAL NETO" || label === "TOTAL FINAL (CON IVA)") {
        data.cell.styles.fillColor = CHARCOAL;
        data.cell.styles.textColor = GOLD;
        data.cell.styles.fontSize = 9.2;
      } else if (label.startsWith("Valor referencia")) {
        data.cell.styles.fillColor = CREAM;
        data.cell.styles.fontSize = 8;
      }
    },
  });
  y = getFinalY(y + 24) + 3;

  if (!doc.commercial.includeIva) {
    pdf.setFont("helvetica", "italic");
    pdf.setFontSize(7.5);
    pdf.setTextColor(...MUTED);
    pdf.text(
      "Nota tributaria: Valores netos expresados en pesos chilenos (CLP). En caso de requerir factura, agregar 19% de IVA.",
      margin,
      y + 2
    );
    y += 7;
  } else {
    y += 4;
  }

  // 5. Logistica y Alcance
  y = drawSectionTitle("4. Logistica, Equipo Humano y Alcance", y);
  autoTable(pdf, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["El Servicio Incluye", "No Incluye"]],
    body: [
      [
        pdfSafe(breakdown.includedList.map((i) => `- ${i}`).join("\n")),
        pdfSafe(breakdown.notIncludedList.map((i) => `- ${i}`).join("\n")),
      ],
    ],
    theme: "grid",
    headStyles: {
      fillColor: CREAM,
      textColor: CHARCOAL,
      fontSize: 8.5,
      fontStyle: "bold",
      lineColor: LIGHT_BORDER,
      lineWidth: 0.25,
    },
    styles: {
      fontSize: 8,
      cellPadding: 3,
      textColor: CHARCOAL,
      lineColor: LIGHT_BORDER,
      lineWidth: 0.25,
      valign: "top",
    },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.58 },
      1: { cellWidth: contentWidth * 0.42 },
    },
  });
  y = getFinalY(y + 28) + 7;

  // 6. Plan de Pagos y Condiciones
  y = drawSectionTitle("5. Plan de Pagos y Condiciones Comerciales", y);
  autoTable(pdf, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Hito de Pago", "%", "Monto CLP", "Vencimiento Referencial"]],
    body: breakdown.installments.map((inst) => [
      pdfSafe(inst.label),
      `${inst.percentage}%`,
      formatClp(inst.amount),
      pdfSafe(
        inst.dueDate
          ? `${inst.dueLabel} (${formatDateEs(inst.dueDate)})`
          : inst.dueLabel
      ),
    ]),
    theme: "grid",
    headStyles: {
      fillColor: CHARCOAL,
      textColor: CREAM,
      fontSize: 8,
      fontStyle: "bold",
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: CHARCOAL,
      lineColor: LIGHT_BORDER,
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 52 },
      1: { halign: "center", cellWidth: 16 },
      2: { halign: "right", fontStyle: "bold", cellWidth: 28 },
      3: { cellWidth: contentWidth - 96 },
    },
  });
  y = getFinalY(y + 24) + 5;

  const terms = [...STANDARD_COMMERCIAL_TERMS];
  if (doc.commercial.customTermsNotes.trim()) {
    terms.push(`Notas adicionales: ${doc.commercial.customTermsNotes.trim()}`);
  }
  if (doc.event.notes.trim()) {
    terms.push(`Observaciones del evento: ${doc.event.notes.trim()}`);
  }

  y = ensureSpace(y, 28);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.4);
  pdf.setTextColor(...MUTED);
  for (const clause of terms) {
    const wrapped = pdf.splitTextToSize(pdfSafe(`- ${clause}`), contentWidth);
    y = ensureSpace(y, wrapped.length * 3.4 + 1.5);
    pdf.text(wrapped, margin, y);
    y += wrapped.length * 3.4 + 1.2;
  }

  // Footer on every page
  const pageCount = pdf.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    pdf.setPage(p);
    pdf.setDrawColor(...GOLD);
    pdf.setLineWidth(0.5);
    pdf.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.setTextColor(...MUTED);
    pdf.text(
      "Fuego de Patio  |  Banqueteria a Fuego Vivo  |  +56 9 6525 2532  |  fuego.de.patio@gmail.com  |  @fuego.de.patio",
      margin,
      pageHeight - 8.5
    );
    pdf.setFont("helvetica", "bold");
    pdf.text(
      pdfSafe(`Pagina ${p} de ${pageCount}`),
      pageWidth - margin,
      pageHeight - 8.5,
      { align: "right" }
    );
  }

  const filename = buildQuoteFilename(doc, "pdf");
  pdf.save(filename);
  return filename;
}
