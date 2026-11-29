import { NextRequest, NextResponse } from "next/server";
import { welcomeEmailSchema } from "@/app/api/users/schema";
import { sendPendingWelcomeEmails } from "@/app/api/users/service";

export const maxDuration = 300;

// El proxy solo deja pasar a SUPER_ADMIN; esto es una segunda barrera.
export async function POST(request: NextRequest) {
  if (request.headers.get("x-user-role") !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = welcomeEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  return NextResponse.json(await sendPendingWelcomeEmails(parsed.data.idUser));
}
