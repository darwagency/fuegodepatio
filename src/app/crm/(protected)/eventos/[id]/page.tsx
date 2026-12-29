import { notFound } from "next/navigation";
import { isValidId } from "@/lib/crm/constants";
import DealDetailView from "@/components/crm/DealDetailView";

export default async function CrmEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const dealId = isValidId(id);
  if (!dealId) notFound();

  return <DealDetailView dealId={dealId} />;
}
