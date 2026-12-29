import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/crm/auth";
import CrmLoginForm from "@/components/crm/CrmLoginForm";

export const dynamic = "force-dynamic";

export default async function CrmLoginPage() {
  const session = await getSession();
  if (session) {
    redirect("/crm");
  }

  return (
    <Suspense
      fallback={
        <div className="crm-app flex min-h-[100svh] items-center justify-center bg-brand-charcoal text-brand-cream/80 text-sm">
          Cargando...
        </div>
      }
    >
      <CrmLoginForm />
    </Suspense>
  );
}
