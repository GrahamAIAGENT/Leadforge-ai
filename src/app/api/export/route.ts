import { Parser } from "json2csv";
import { NextResponse } from "next/server";
import { getDemoPipelineLeadRows } from "@/lib/dev/demoLeads";
import { isNoBackendDemo } from "@/lib/dev/testMode";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/supabase/auth";

const FIELDS = [
  "id",
  "user_id",
  "name",
  "phone",
  "website",
  "address",
  "outreach",
  "lead_score",
  "intent",
  "created_at",
];

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isNoBackendDemo()) {
    const rows = getDemoPipelineLeadRows();
    const parser = new Parser({ fields: FIELDS });
    const csv = rows.length ? parser.parse(rows) : FIELDS.join(",");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="leads-demo.csv"',
      },
    });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const { data, error } = await admin
    .from("leads")
    .select("*")
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = data ?? [];
  const parser = new Parser({ fields: FIELDS });
  const csv = rows.length ? parser.parse(rows) : FIELDS.join(",");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="leads.csv"',
    },
  });
}
