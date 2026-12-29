import { redirect } from "next/navigation";
import { getSession } from "@/lib/crm/auth";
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

  return <CrmShell user={session}>{children}</CrmShell>;
}
