import { NextRequest, NextResponse } from "next/server";
import { createUserSchema } from "@/app/api/users/schema";
import {
  createStaffOrClient,
  getUsers,
  toPublicUser,
} from "@/app/api/users/service";

// El proxy solo deja pasar a SUPER_ADMIN; esto es una segunda barrera.
function isAuthenticated(request: NextRequest) {
  return request.headers.get("x-user-role") === "SUPER_ADMIN";
}

export async function GET(request: NextRequest) {
  if (!isAuthenticated(request)) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const users = await getUsers();
  return NextResponse.json({ users });
}

export async function POST(request: NextRequest) {
  if (!isAuthenticated(request)) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const result = await createStaffOrClient(parsed.data);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }

  return NextResponse.json(
    { user: toPublicUser(result.user) },
    { status: 201 }
  );
}
