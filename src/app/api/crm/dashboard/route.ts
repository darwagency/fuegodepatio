import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/crm/auth";
import { getDashboardData } from "@/lib/crm/queries";

export async function GET() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  try {
    const data = await getDashboardData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Dashboard error:", err);
    return NextResponse.json(
      { error: "No se pudo cargar el resumen del CRM." },
      { status: 500 }
    );
  }
}
