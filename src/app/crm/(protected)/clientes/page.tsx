import { getClientsList } from "@/lib/crm/queries";
import ClientsView from "@/components/crm/ClientsView";

export const dynamic = "force-dynamic";

export default async function CrmClientsPage() {
  const initialClients = await getClientsList();
  return <ClientsView initialClients={initialClients} />;
}
