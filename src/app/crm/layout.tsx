import type { Metadata } from "next";
import "../cotizador/cotizador.css";
import "./crm.css";

export const metadata: Metadata = {
  title: "CRM Comercial | Fuego de Patio",
  description:
    "Panel interno de gestión comercial, pipeline de eventos, clientes, pagos y cotizador conectado a Neon Postgres.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CrmRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
