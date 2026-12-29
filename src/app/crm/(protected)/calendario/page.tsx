import { getDealsList } from "@/lib/crm/queries";
import CalendarView from "@/components/crm/CalendarView";

export const dynamic = "force-dynamic";

export default async function CrmCalendarPage() {
  const now = new Date();
  const initialMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const initialDeals = await getDealsList({ month: initialMonth });
  return <CalendarView initialDeals={initialDeals} initialMonth={initialMonth} />;
}
