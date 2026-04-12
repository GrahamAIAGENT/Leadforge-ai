import { NextResponse } from "next/server";
import { z } from "zod";
import { enrichLead } from "@/lib/enrichment/orchestrate";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { LeadProfileSchema } from "@/types/lead";

const BodySchema = z.object({
  raw: z.string().optional(),
  name: z.string().optional(),
  email: z.string().optional(),
  company: z.string().optional(),
  domain: z.string().optional(),
  linkedin: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const body = BodySchema.parse(json);
    if (
      !body.raw &&
      !body.name &&
      !body.email &&
      !body.company &&
      !body.domain &&
      !body.linkedin
    ) {
      return NextResponse.json(
        { error: "Provide at least one of: raw, name, email, company, domain, linkedin" },
        { status: 400 }
      );
    }

    const profile = await enrichLead(body);
    const checked = LeadProfileSchema.safeParse(profile);
    if (!checked.success) {
      return NextResponse.json(
        { error: "Profile validation failed", details: checked.error.flatten() },
        { status: 500 }
      );
    }

    const admin = getSupabaseAdmin();
    let persisted = false;
    let id: string | undefined;
    if (admin) {
      const { data, error } = await admin
        .from("lead_enrichments")
        .insert({
          input: body,
          profile: checked.data,
        })
        .select("id")
        .single();
      if (error) {
        console.error("Supabase insert error", error);
      } else if (data?.id) {
        persisted = true;
        id = data.id as string;
      }
    }

    return NextResponse.json({
      profile: checked.data,
      persisted,
      id,
    });
  } catch (e) {
    console.error(e);
    const message = e instanceof Error ? e.message : "Enrichment failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
