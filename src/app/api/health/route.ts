import { NextResponse } from "next/server";
import { isDatabaseUp } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const up = await isDatabaseUp();
  return NextResponse.json(
    { api: "ok", database: up ? "connected" : "disconnected" },
    { status: up ? 200 : 503 },
  );
}
