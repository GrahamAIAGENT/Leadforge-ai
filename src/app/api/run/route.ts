import { NextResponse } from "next/server";
import { z } from "zod";
import { batchEnrich, parseBatchEnrichResult } from "@/lib/enrichment/batchEnrich";
import { filterLeads } from "@/lib/filter/filterLeads";
import { scrapeGoogleMaps } from "@/lib/scraper/googleMaps";
import { isNoBackendDemo } from "@/lib/dev/testMode";
import { getSessionUser } from "@/lib/supabase/auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const DAILY_RUN_LIMIT = 5;

const BodySchema = z
  .object({
    query: z.string().min(1, "query is required"),
    location: z.string().min(1, "location is required"),
  })
  .strict();

function startOfUtcDay(): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const json = await request.json();
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid body",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();
    const skipDbWrites = isNoBackendDemo();

    if (admin && !skipDbWrites) {
      const dayStart = startOfUtcDay().toISOString();
      const { count, error: countError } = await admin
        .from("usage_logs")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("run_at", dayStart);

      if (countError) {
        console.error(countError);
        return NextResponse.json(
          { error: "Could not verify usage limit" },
          { status: 500 }
        );
      }

      if ((count ?? 0) >= DAILY_RUN_LIMIT) {
        return NextResponse.json(
          {
            error: `Daily limit of ${DAILY_RUN_LIMIT} runs reached. Try again tomorrow (UTC).`,
          },
          { status: 429 }
        );
      }

      const { error: logError } = await admin.from("usage_logs").insert({
        user_id: user.id,
        kind: "pipeline_run",
      });
      if (logError) {
        console.error(logError);
        return NextResponse.json(
          { error: "Could not record usage" },
          { status: 500 }
        );
      }
    }

    const { query, location } = parsed.data;
    const scraped = await scrapeGoogleMaps(query, location);
    const filtered = filterLeads(scraped);
    const enrichedRaw = await batchEnrich(filtered.slice(0, 25));
    const enriched = parseBatchEnrichResult(enrichedRaw);

    if (!admin || skipDbWrites) {
      return NextResponse.json({
        scraped: scraped.length,
        qualified: filtered.length,
        saved: 0,
        leads: enriched,
        warning: skipDbWrites
          ? "Demo mode: results not persisted (no DB / no FK user)."
          : "Supabase not configured",
        demo: skipDbWrites,
      });
    }

    const inserts = enriched.map((lead) => ({
      user_id: user.id,
      name: lead.name,
      phone: lead.phone || null,
      website: lead.website || null,
      address: lead.address || null,
      outreach: lead.outreach,
      lead_score: lead.lead_score,
      intent: lead.intent,
    }));

    if (inserts.length) {
      const { error } = await admin.from("leads").insert(inserts);
      if (error) {
        console.error(error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({
      scraped: scraped.length,
      qualified: filtered.length,
      saved: inserts.length,
      leads: enriched,
    });
  } catch (e) {
    console.error(e);
    const message = e instanceof Error ? e.message : "Run failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
