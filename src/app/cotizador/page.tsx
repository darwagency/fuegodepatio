import type { Metadata } from "next";
import CotizadorApp from "@/components/cotizador/CotizadorApp";
import "./cotizador.css";

export const metadata: Metadata = {
  title: "Cotizador Interno | Fuego de Patio",
  description:
    "Herramienta interna de cotización dinámica para eventos y banquetería a fuego vivo de Fuego de Patio.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CotizadorPage() {
  return <CotizadorApp />;
}
