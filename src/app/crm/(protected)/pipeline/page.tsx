import { Suspense } from "react";
import { getDealsList } from "@/lib/crm/queries";
import PipelineView from "@/components/crm/PipelineView";

export const dynamic = "force-dynamic";

export default async function CrmPipelinePage() {
  const initialDeals = await getDealsList();
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl bg-white/70" />
      }
    >
      <PipelineView initialDeals={initialDeals} />
    </Suspense>
  );
}
