import { notFound } from "next/navigation";
import { isValidId } from "@/lib/crm/constants";
import ClientDetailView from "@/components/crm/ClientDetailView";

export default async function CrmClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const clientId = isValidId(id);
  if (!clientId) notFound();

  return <ClientDetailView clientId={clientId} />;
}
