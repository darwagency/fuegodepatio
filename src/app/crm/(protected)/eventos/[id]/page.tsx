import { notFound } from "next/navigation";
import { isValidId } from "@/lib/crm/constants";
import { getDealDetail } from "@/lib/crm/queries";
import DealDetailView from "@/components/crm/DealDetailView";

export const dynamic = "force-dynamic";

export default async function CrmEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const dealId = isValidId(id);
  if (!dealId) notFound();

  const initialData = await getDealDetail(dealId);
  if (!initialData) notFound();

  return <DealDetailView dealId={dealId} initialData={initialData} />;
}
