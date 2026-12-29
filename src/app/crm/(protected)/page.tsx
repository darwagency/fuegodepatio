import { getDashboardData } from "@/lib/crm/queries";
import DashboardView from "@/components/crm/DashboardView";

export const dynamic = "force-dynamic";

export default async function CrmDashboardPage() {
  const initialData = await getDashboardData();
  return <DashboardView initialData={initialData} />;
}
