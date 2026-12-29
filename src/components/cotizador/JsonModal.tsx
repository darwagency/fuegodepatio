"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  buildQuoteFilename,
  parseAndValidateQuoteJson,
  serializeQuoteToJson,
} from "@/lib/cotizador/schema";
import type { QuoteDocumentV1 } from "@/lib/cotizador/types";
import { IconAlert, IconCheck, IconCopy, IconDownload, IconUpload, IconX } from "./Icons";

interface JsonModalProps {
  open: boolean;
  initialMode: "export" | "import";
  doc: QuoteDocumentV1;
  onClose: () => void;
  onLoadQuote: (nextDoc: QuoteDocumentV1, warnings: string[]) => void;
}

export default function JsonModal({
  open,
  initialMode,
  doc,
  onClose,
  onLoadQuote,
}: JsonModalProps) {
  const [mode, setMode] = useState<"export" | "import">(initialMode);
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const jsonOutput = useMemo(
    () => (open ? serializeQuoteToJson(doc) : ""),
    [open, doc]
  );

  const byteSize = useMemo(() => {
    if (!jsonOutput) return 0;
    return new Blob([jsonOutput]).size;
  }, [jsonOutput]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonOutput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setImportError("No se pudo copiar automáticamente. Selecciona el texto y copia manualmente.");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([jsonOutput], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = buildQuoteFilename(doc, "json");
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setImportText(content);
      setImportError("");
    };
    reader.onerror = () => {
      setImportError("No se pudo leer el archivo seleccionado.");
    };
    reader.readAsText(file, "utf-8");
    e.target.value = "";
  };

  const handleApplyImport = () => {
    const res = parseAndValidateQuoteJson(importText);
    if (!res.ok) {
      setImportError(res.error);
      return;
    }
    setImportError("");
    setImportText("");
    onLoadQuote(res.doc, res.warnings);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Exportar o cargar plantilla JSON"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90svh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-brand-charcoal/10 bg-brand-charcoal px-5 py-4 text-brand-cream">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-gold">
              Esquema v1.1.0 · Compatible v1.0.0
            </p>
            <h2 className="ctz-display text-lg font-bold">Plantilla JSON</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana JSON"
            className="flex size-9 items-center justify-center rounded-full bg-white/10 text-brand-cream hover:bg-white/20"
          >
            <IconX />
          </button>
        </div>

        {/* Mode switcher */}
        <div className="grid grid-cols-2 gap-1 bg-brand-cream/60 p-2">
          <button
            type="button"
            onClick={() => {
              setMode("export");
              setImportError("");
            }}
            className={`min-h-10 rounded-xl text-xs font-bold transition ${
              mode === "export"
                ? "bg-brand-charcoal text-brand-gold shadow-sm"
                : "text-brand-charcoal/70 hover:text-brand-charcoal"
            }`}
          >
            Exportar / Ver JSON
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("import");
              setImportError("");
            }}
            className={`min-h-10 rounded-xl text-xs font-bold transition ${
              mode === "import"
                ? "bg-brand-charcoal text-brand-gold shadow-sm"
                : "text-brand-charcoal/70 hover:text-brand-charcoal"
            }`}
          >
            Cargar / Retomar JSON
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {mode === "export" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-brand-charcoal/70">
                <span>
                  Incluye fórmula, menú, extras activos y snapshot de totales.
                </span>
                <span className="cotizador-tabular rounded-full bg-brand-cream px-2.5 py-0.5 font-bold text-brand-charcoal">
                  {(byteSize / 1024).toFixed(1)} KB
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-gold px-4 text-xs font-bold text-brand-charcoal hover:brightness-95"
                >
                  <IconDownload className="size-4" />
                  <span>Descargar .json</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-charcoal px-4 text-xs font-bold text-brand-cream hover:bg-brand-charcoal/90"
                >
                  {copied ? (
                    <>
                      <IconCheck className="size-4 text-brand-gold" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <IconCopy className="size-4 text-brand-gold" />
                      <span>Copiar JSON</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="max-h-80 overflow-auto rounded-2xl border border-brand-charcoal/15 bg-[#1e1610] p-3.5 text-[11px] leading-relaxed text-[#faf3e0]">
                <code>{jsonOutput}</code>
              </pre>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-brand-charcoal/75">
                Sube un archivo <code className="rounded bg-brand-cream px-1 py-0.5 font-mono text-[11px]">.json</code> exportado previamente o pega el contenido para retomar una cotización al instante.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-gold bg-brand-cream/40 px-4 text-xs font-bold text-brand-charcoal transition hover:bg-brand-cream"
              >
                <IconUpload className="size-4" />
                <span>Seleccionar archivo .json desde el teléfono o PC</span>
              </button>

              {importError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800"
                >
                  <IconAlert className="mt-0.5 size-4 shrink-0 text-red-600" />
                  <span>{importError}</span>
                </div>
              )}

              <textarea
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  if (importError) setImportError("");
                }}
                rows={10}
                placeholder='Pega aquí el contenido JSON {"schemaVersion":"1.1.0", ...}'
                aria-label="Contenido JSON de cotización"
                className="w-full rounded-2xl border border-brand-charcoal/20 bg-brand-cream/20 p-3 font-mono text-xs text-brand-charcoal focus:border-brand-gold focus:bg-white focus:outline-none"
              />

              <button
                id="ctz-json-load-btn"
                type="button"
                onClick={handleApplyImport}
                disabled={!importText.trim()}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-gold px-4 text-sm font-bold text-brand-charcoal shadow-sm transition hover:brightness-95 disabled:opacity-45"
              >
                <IconCheck className="size-4" />
                <span>Validar y cargar cotización</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
