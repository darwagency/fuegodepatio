import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/crm/auth";
import { getHealthSnapshot } from "@/lib/crm/queries";

export async function GET() {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;

  const snapshot = await getHealthSnapshot();
  return NextResponse.json(snapshot, { status: snapshot.ok ? 200 : 500 });
}
