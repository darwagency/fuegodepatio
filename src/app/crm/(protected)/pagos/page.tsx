import { getPaymentsList } from "@/lib/crm/queries";
import PaymentsView from "@/components/crm/PaymentsView";

export const dynamic = "force-dynamic";

export default async function CrmPaymentsPage() {
  const initialData = await getPaymentsList();
  return <PaymentsView initialData={initialData} />;
}
