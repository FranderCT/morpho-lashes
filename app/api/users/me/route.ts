import { NextRequest, NextResponse } from "next/server";
import { getUserById, toPublicUser } from "@/app/api/users/service";

export async function GET(request: NextRequest) {
  const idUser = request.headers.get("x-user-id");
  if (!idUser) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const user = await getUserById(idUser);
  if (!user) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({ user: toPublicUser(user) });
}
