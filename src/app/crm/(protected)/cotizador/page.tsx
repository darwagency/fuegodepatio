import { CotizadorCrmApp } from "@/components/cotizador/CotizadorApp";
import { isValidId } from "@/lib/crm/constants";
import { getDealDetail, getDealsList, getQuoteById } from "@/lib/crm/queries";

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

  const [initialDeals, initialQuote, dealDetail] = await Promise.all([
    getDealsList(),
    quoteId ? getQuoteById(quoteId) : Promise.resolve(null),
    !quoteId && dealId ? getDealDetail(dealId) : Promise.resolve(null),
  ]);

  return (
    <CotizadorCrmApp
      key={`q-${quoteId ?? 0}-d-${dealId ?? 0}`}
      initialQuoteDbId={quoteId}
      initialDealId={dealId}
      initialDeals={initialDeals}
      initialQuote={initialQuote}
      initialDeal={dealDetail?.deal ?? null}
    />
  );
}
