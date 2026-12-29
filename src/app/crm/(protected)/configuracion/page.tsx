import { redirect } from "next/navigation";
import { getSession } from "@/lib/crm/auth";
import {
  getEnabledModules,
  getHealthSnapshot,
  getUsersList,
} from "@/lib/crm/queries";
import SettingsView from "@/components/crm/SettingsView";

export const dynamic = "force-dynamic";

export default async function CrmSettingsPage() {
  const session = await getSession();
  if (!session) redirect("/crm/login");

  const [initialHealth, initialUsers, initialModules] = await Promise.all([
    getHealthSnapshot(),
    getUsersList(),
    getEnabledModules(),
  ]);

  return (
    <SettingsView
      user={session}
      initialHealth={initialHealth}
      initialUsers={initialUsers}
      initialModules={initialModules}
    />
  );
}
