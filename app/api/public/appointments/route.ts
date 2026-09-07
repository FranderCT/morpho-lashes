import { NextResponse } from "next/server";
import { listAvailableSlots } from "@/app/api/public/appointments/repository";

export async function GET() {
  const slots = await listAvailableSlots();
  return NextResponse.json({ slots });
}
