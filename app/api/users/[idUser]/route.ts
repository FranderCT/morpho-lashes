import { NextRequest, NextResponse } from "next/server";
import { updateUserSchema } from "@/app/api/users/schema";
import {
  deleteUser,
  toPublicUser,
  updateUser,
} from "@/app/api/users/service";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ idUser: string }> }
) {
  if (!request.headers.get("x-user-id")) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateUserSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { idUser } = await params;
  const result = await updateUser(idUser, parsed.data);

  if ("error" in result) {
    const status = result.error === "NOT_FOUND" ? 404 : 409;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({ user: toPublicUser(result.user) });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ idUser: string }> }
) {
  const currentUserId = request.headers.get("x-user-id");
  if (!currentUserId) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const { idUser } = await params;
  if (currentUserId === idUser) {
    return NextResponse.json(
      { error: "CANNOT_DELETE_SELF" },
      { status: 409 }
    );
  }

  const result = await deleteUser(idUser);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
