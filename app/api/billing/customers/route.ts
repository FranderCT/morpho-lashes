import { NextRequest, NextResponse } from "next/server";
import { getBillingCustomers } from "@/app/api/billing/service";
import { isStaff, type Role } from "@/lib/roles";

/** Clientas con sus servicios pagados, para elegirlas al cobrar (admin incluido, a diferencia de /api/users). */
export async function GET(request: NextRequest) {
  if (!isStaff(request.headers.get("x-user-role") as Role | null)) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  return NextResponse.json({ customers: await getBillingCustomers() });
}
