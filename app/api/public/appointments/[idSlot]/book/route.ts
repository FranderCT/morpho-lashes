import { NextRequest, NextResponse } from "next/server";
import { bookSlotSchema } from "@/app/api/public/appointments/schema";
import { bookSlot } from "@/app/api/public/appointments/repository";
import { getUserById, updateUserPhone } from "@/app/api/users/service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ idSlot: string }> }
) {
  const idUser = request.headers.get("x-user-id");
  const customer = idUser ? await getUserById(idUser) : null;
  if (!customer) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const [{ idSlot }, body] = await Promise.all([
    params,
    request.json().catch(() => null),
  ]);
  const parsed = bookSlotSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const result = await bookSlot(idSlot, customer, parsed.data, { requireHold: true });

  if ("error" in result) {
    if (result.error === "SERVICE_UNAVAILABLE") {
      return NextResponse.json(
        { error: "SERVICE_UNAVAILABLE" },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: result.error }, { status: 409 });
  }

  if (customer.phone !== parsed.data.customerPhone) {
    await updateUserPhone(customer.idUser, parsed.data.customerPhone);
  }

  return NextResponse.json({ ok: true });
}
