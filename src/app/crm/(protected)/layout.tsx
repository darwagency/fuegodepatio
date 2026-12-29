import { redirect } from "next/navigation";
import { getSession } from "@/lib/crm/auth";
import { getShellMeta } from "@/lib/crm/queries";
import CrmShell from "@/components/crm/CrmShell";

export const dynamic = "force-dynamic";

export default async function CrmProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/crm/login");
  }

  const shellMeta = await getShellMeta();

  return (
    <CrmShell
      user={session}
      enabledModules={shellMeta.enabledModules}
      newLeadsCount={shellMeta.newLeadsCount}
    >
      {children}
    </CrmShell>
  );
}
