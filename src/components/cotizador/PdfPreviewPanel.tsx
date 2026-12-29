"use client";

import React, { useEffect, useRef, useState } from "react";
import { generateQuotePdfPreview } from "@/lib/cotizador/pdf";
import type {
  PdfDisplayMode,
  QuoteBreakdown,
  QuoteDocumentV1,
} from "@/lib/cotizador/types";
import {
  IconDownload,
  IconFileText,
  IconMinus,
  IconPlus,
} from "./Icons";

interface PdfPreviewPanelProps {
  doc: QuoteDocumentV1;
  breakdown: QuoteBreakdown;
  mode: "sidebar" | "full";
  isExportingPdf: boolean;
  onExportPdf: () => void;
  onChange?: (updater: (prev: QuoteDocumentV1) => QuoteDocumentV1) => void;
  onExpandFull?: () => void;
}

const DISPLAY_MODES: Array<{ id: PdfDisplayMode; label: string }> = [
  { id: "detallado", label: "Detallado" },
  { id: "resumen_categoria", label: "Por categoría" },
  { id: "paquete_cerrado", label: "Paquete cerrado" },
];

export default function PdfPreviewPanel({
  doc,
  breakdown,
  mode,
  isExportingPdf,
  onExportPdf,
  onChange,
  onExpandFull,
}: PdfPreviewPanelProps) {
  const isFull = mode === "full";
  const [pages, setPages] = useState<string[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<"rendering" | "ready" | "fallback" | "error">("rendering");
  const [errorMsg, setErrorMsg] = useState("");
  const [zoom, setZoom] = useState<number>(100);

  const renderIdRef = useRef(0);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const currentId = ++renderIdRef.current;

    const timer = window.setTimeout(async () => {
      if (renderIdRef.current !== currentId) return;
      setStatus((prev) => (prev === "fallback" ? "fallback" : "rendering"));
      setErrorMsg("");

      let pdfBlobUrl: string | null = null;
      try {
        const { blob, bytes, pageCount: count } = await generateQuotePdfPreview(
          doc,
          breakdown
        );
        if (renderIdRef.current !== currentId) return;

        pdfBlobUrl = URL.createObjectURL(blob);
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
        }
        blobUrlRef.current = pdfBlobUrl;
        setBlobUrl(pdfBlobUrl);
        setPageCount(count);

        // Render exact A4 PDF pages onto offscreen canvases via pdfjs-dist
        try {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

          const loadingTask = pdfjs.getDocument({ data: bytes.slice() });
          const pdfDoc = await loadingTask.promise;
          if (renderIdRef.current !== currentId) {
            void loadingTask.destroy();
            return;
          }

          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const baseScale = isFull ? 1.5 : 1.1;
          const renderedPages: string[] = [];

          for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
            if (renderIdRef.current !== currentId) {
              void loadingTask.destroy();
              return;
            }
            const page = await pdfDoc.getPage(pageNum);
            const viewport = page.getViewport({ scale: baseScale * dpr });
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.floor(viewport.width));
            canvas.height = Math.max(1, Math.floor(viewport.height));
            const ctx = canvas.getContext("2d");
            if (!ctx) continue;

            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            await page.render({
              canvas,
              canvasContext: ctx,
              viewport,
            }).promise;

            renderedPages.push(canvas.toDataURL("image/png"));
          }

          void loadingTask.destroy();

          if (renderIdRef.current !== currentId) return;
          setPages(renderedPages);
          setStatus("ready");
        } catch (pdfjsErr) {
          console.warn("pdfjs canvas preview fallback:", pdfjsErr);
          if (renderIdRef.current !== currentId) return;
          setStatus("fallback");
        }
      } catch (err) {
        if (renderIdRef.current !== currentId) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "No se pudo generar la vista previa del PDF."
        );
        setStatus("error");
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
    };
  }, [breakdown, doc, isFull]);

  const widthPct = Math.min(140, Math.max(60, zoom));

  return (
    <div className="overflow-hidden rounded-2xl border border-brand-gold/35 bg-white shadow-lg">
      {/* Dark Charcoal Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-brand-charcoal px-4 py-3 text-brand-cream">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold">
            <IconFileText className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold tracking-wide text-white">
              Vista previa PDF
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  status === "rendering"
                    ? "bg-amber-500/25 text-amber-200"
                    : status === "error"
                    ? "bg-red-500/25 text-red-200"
                    : "bg-emerald-500/25 text-emerald-200"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    status === "rendering"
                      ? "animate-pulse bg-amber-300"
                      : status === "error"
                      ? "bg-red-300"
                      : "bg-emerald-300"
                  }`}
                />
                {status === "rendering"
                  ? "Actualizando..."
                  : status === "error"
                  ? "Error"
                  : `En vivo · ${pageCount || pages.length} pág.`}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {isFull && status === "ready" && (
            <div className="hidden sm:inline-flex items-center rounded-lg border border-brand-cream/20 bg-white/5 p-0.5 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(60, z - 15))}
                aria-label="Reducir zoom"
                className="flex size-6 items-center justify-center rounded hover:bg-white/10"
              >
                <IconMinus className="size-3" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(100)}
                className="cotizador-tabular px-1.5 hover:text-brand-gold"
              >
                {zoom}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(140, z + 15))}
                aria-label="Aumentar zoom"
                className="flex size-6 items-center justify-center rounded hover:bg-white/10"
              >
                <IconPlus className="size-3" />
              </button>
            </div>
          )}

          {blobUrl && (
            <a
              href={blobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-8 items-center rounded-lg border border-brand-cream/20 bg-white/8 px-2.5 text-[11px] font-bold text-brand-cream transition hover:bg-white/15"
            >
              Abrir
            </a>
          )}

          {!isFull && onExpandFull && (
            <button
              type="button"
              onClick={onExpandFull}
              className="inline-flex min-h-8 items-center rounded-lg border border-brand-gold/40 bg-brand-gold/15 px-2.5 text-[11px] font-bold text-brand-gold transition hover:bg-brand-gold/25"
            >
              Ampliar
            </button>
          )}

          <button
            type="button"
            onClick={onExportPdf}
            disabled={isExportingPdf}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-brand-gold px-2.5 text-[11px] font-bold text-brand-charcoal transition hover:brightness-95 disabled:opacity-60"
          >
            <IconDownload className="size-3.5" />
            <span>{isExportingPdf ? "..." : isFull ? "Descargar PDF" : "PDF"}</span>
          </button>
        </div>
      </div>

      {/* Quick PDF Presentation Toggles (full mode) */}
      {isFull && onChange && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-charcoal/10 bg-brand-cream/55 px-4 py-2.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            {DISPLAY_MODES.map((m) => {
              const active = doc.commercial.pdfOptions.pricingDisplay === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      commercial: {
                        ...prev.commercial,
                        pdfOptions: {
                          ...prev.commercial.pdfOptions,
                          pricingDisplay: m.id,
                        },
                      },
                    }))
                  }
                  className={`min-h-7 rounded-full px-2.5 font-bold transition ${
                    active
                      ? "bg-brand-charcoal text-brand-gold"
                      : "border border-brand-charcoal/15 bg-white text-brand-charcoal/80 hover:border-brand-gold"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-brand-charcoal/85">
              <input
                type="checkbox"
                checked={doc.commercial.includeIva}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    commercial: {
                      ...prev.commercial,
                      includeIva: e.target.checked,
                    },
                  }))
                }
                className="size-3.5 accent-brand-gold"
              />
              IVA 19%
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-brand-charcoal/85">
              <input
                type="checkbox"
                checked={doc.commercial.pdfOptions.showUnitPrices}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    commercial: {
                      ...prev.commercial,
                      pdfOptions: {
                        ...prev.commercial.pdfOptions,
                        showUnitPrices: e.target.checked,
                      },
                    },
                  }))
                }
                className="size-3.5 accent-brand-gold"
              />
              P. unit.
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-brand-charcoal/85">
              <input
                type="checkbox"
                checked={doc.commercial.pdfOptions.showTerms}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    commercial: {
                      ...prev.commercial,
                      pdfOptions: {
                        ...prev.commercial.pdfOptions,
                        showTerms: e.target.checked,
                      },
                    },
                  }))
                }
                className="size-3.5 accent-brand-gold"
              />
              Condiciones
            </label>
          </div>
        </div>
      )}

      {/* A4 Document Sheet Viewport */}
      <div
        className={`overflow-y-auto bg-[#E8DFCC]/70 p-3 sm:p-5 ${
          isFull
            ? "min-h-[55svh]"
            : "max-h-[calc(100svh-245px)] min-h-[360px]"
        }`}
      >
        {status === "error" ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-xs font-semibold text-red-900">
            <p>{errorMsg}</p>
            {blobUrl && (
              <a
                href={blobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block underline"
              >
                Abrir PDF generado directamente
              </a>
            )}
          </div>
        ) : status === "fallback" && blobUrl ? (
          <div className="space-y-2">
            <iframe
              src={blobUrl}
              title="Vista previa PDF"
              className="h-[72svh] w-full rounded-xl border border-brand-charcoal/15 bg-white shadow-sm"
            />
          </div>
        ) : pages.length === 0 ? (
          <div className="flex aspect-[210/297] w-full flex-col items-center justify-center gap-3 rounded-lg bg-white p-6 text-center shadow-md">
            <div className="size-7 animate-spin rounded-full border-2 border-brand-gold border-t-transparent" />
            <p className="text-xs font-semibold text-brand-charcoal/70">
              Generando vista previa exacta del PDF...
            </p>
          </div>
        ) : (
          <div className="mx-auto flex flex-col items-center gap-4">
            {pages.map((src, idx) => (
              <figure
                key={`${idx}-${pages.length}`}
                style={isFull ? { width: `${widthPct}%` } : undefined}
                className={`w-full max-w-full overflow-hidden rounded-sm bg-white shadow-[0_10px_28px_rgba(45,32,23,0.18)] ring-1 ring-brand-charcoal/10 transition-opacity ${
                  status === "rendering" ? "opacity-80" : "opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`Página ${idx + 1} de ${pages.length} de la cotización PDF`}
                  className="block h-auto w-full"
                />
                <figcaption className="border-t border-brand-charcoal/8 bg-brand-cream/30 px-3 py-1 text-right text-[10px] font-bold text-brand-charcoal/55">
                  Página {idx + 1} de {pages.length}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
