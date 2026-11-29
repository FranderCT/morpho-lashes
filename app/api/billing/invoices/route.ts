import { NextRequest, NextResponse } from "next/server";
import { listInvoices } from "@/app/api/billing/repository";
import { createInvoiceSchema } from "@/app/api/billing/schema";
import { registerInvoice } from "@/app/api/billing/service";
import { isStaff, type Role } from "@/lib/roles";

// El proxy solo deja pasar al equipo; esto es una segunda barrera.
function staffId(request: NextRequest) {
  return isStaff(request.headers.get("x-user-role") as Role | null)
    ? request.headers.get("x-user-id")
    : null;
}

export async function GET(request: NextRequest) {
  if (!staffId(request)) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }
  return NextResponse.json({ invoices: await listInvoices() });
}

export async function POST(request: NextRequest) {
  const idUser = staffId(request);
  if (!idUser) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const result = await registerInvoice(parsed.data, idUser);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }

  return NextResponse.json(result, { status: 201 });
}
