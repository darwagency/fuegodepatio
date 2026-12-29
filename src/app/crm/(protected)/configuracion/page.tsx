import { redirect } from "next/navigation";
import { getSession } from "@/lib/crm/auth";
import SettingsView from "@/components/crm/SettingsView";

export default async function CrmSettingsPage() {
  const session = await getSession();
  if (!session) redirect("/crm/login");
  return <SettingsView user={session} />;
}
