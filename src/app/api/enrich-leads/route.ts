import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export type EnrichLeadRow = {
  id: string;
  created_at: string;
  input: Record<string, unknown>;
  profile: Record<string, unknown>;
};

/** Legacy single-lead enrichment records (table: lead_enrichments). */
export async function GET() {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ leads: [], warning: "Supabase not configured" });
  }

  const { data, error } = await admin
    .from("lead_enrichments")
    .select("id, created_at, input, profile")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ leads: data as EnrichLeadRow[] });
}
