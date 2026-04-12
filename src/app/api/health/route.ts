import { NextResponse } from "next/server";

/** Quick check that the dev server is up: GET /api/health → 200 */
export async function GET() {
  return NextResponse.json({ ok: true, service: "leadforge-ai" });
}
