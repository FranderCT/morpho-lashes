import { NextResponse } from "next/server";
import { listActiveServices } from "@/app/api/services/repository";

export async function GET() {
  const services = await listActiveServices();
  return NextResponse.json({ services });
}
