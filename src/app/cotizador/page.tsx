import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LegacyCotizadorRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  if (typeof sp.quoteId === "string" && sp.quoteId) qs.set("quoteId", sp.quoteId);
  if (typeof sp.dealId === "string" && sp.dealId) qs.set("dealId", sp.dealId);
  const query = qs.toString();
  redirect(query ? `/crm/cotizador?${query}` : "/crm/cotizador");
}
