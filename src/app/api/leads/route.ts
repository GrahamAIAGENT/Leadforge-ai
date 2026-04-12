import { NextResponse } from "next/server";
import { getDemoPipelineLeadRows } from "@/lib/dev/demoLeads";
import { isNoBackendDemo } from "@/lib/dev/testMode";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/supabase/auth";
import type { PipelineLeadRow } from "@/types/pipeline";

/** Pipeline leads for the signed-in user (ignores query params). */
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isNoBackendDemo()) {
    return NextResponse.json({
      leads: getDemoPipelineLeadRows(),
      demo: true,
    });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({
      leads: [],
      warning: "Supabase not configured",
    });
  }

  const { data, error } = await admin
    .from("leads")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ leads: (data ?? []) as PipelineLeadRow[] });
}
