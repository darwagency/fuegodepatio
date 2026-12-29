import { getQuotesList } from "@/lib/crm/queries";
import QuotesListView from "@/components/crm/QuotesListView";

export const dynamic = "force-dynamic";

export default async function CrmQuotesPage() {
  const initialQuotes = await getQuotesList();
  return <QuotesListView initialQuotes={initialQuotes} />;
}
