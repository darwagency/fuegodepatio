import { notFound } from "next/navigation";
import { isValidId } from "@/lib/crm/constants";
import { getClientDetail } from "@/lib/crm/queries";
import ClientDetailView from "@/components/crm/ClientDetailView";

export const dynamic = "force-dynamic";

export default async function CrmClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const clientId = isValidId(id);
  if (!clientId) notFound();

  const initialData = await getClientDetail(clientId);
  if (!initialData) notFound();

  return <ClientDetailView clientId={clientId} initialData={initialData} />;
}
