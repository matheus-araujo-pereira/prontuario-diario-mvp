import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      project: "prontuario-diario-mvp",
      mode: "demo_vitrine",
      timestamp: new Date().toISOString(),
    },
    { status: 200 },
  );
}
