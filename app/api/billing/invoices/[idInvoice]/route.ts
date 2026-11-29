import { NextRequest, NextResponse } from "next/server";
import { voidInvoice } from "@/app/api/billing/service";
import { isStaff, type Role } from "@/lib/roles";

/** Anula una factura. No se borra: queda en el historial y deja de contar para fidelidad. */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ idInvoice: string }> }
) {
  if (!isStaff(request.headers.get("x-user-role") as Role | null)) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const { idInvoice } = await params;
  const result = await voidInvoice(idInvoice);
  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.error === "NOT_FOUND" ? 404 : 409 }
    );
  }

  return NextResponse.json({ ok: true });
}
