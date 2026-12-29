import { CotizadorCrmApp } from "@/components/cotizador/CotizadorApp";
import { isValidId } from "@/lib/crm/constants";

export const dynamic = "force-dynamic";

export default async function CrmCotizadorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const quoteId =
    typeof sp.quoteId === "string" ? isValidId(sp.quoteId) : null;
  const dealId = typeof sp.dealId === "string" ? isValidId(sp.dealId) : null;

  return (
    <CotizadorCrmApp
      key={`q-${quoteId ?? 0}-d-${dealId ?? 0}`}
      initialQuoteDbId={quoteId}
      initialDealId={dealId}
    />
  );
}
