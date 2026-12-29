import { Suspense } from "react";
import PipelineView from "@/components/crm/PipelineView";

export default function CrmPipelinePage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl bg-white/70" />
      }
    >
      <PipelineView />
    </Suspense>
  );
}
