import OpenAI from "openai";
import { z } from "zod";
import { isTestMode } from "@/lib/dev/testMode";
import type { ScrapedLead } from "@/lib/scraper/googleMaps";

const IntentEnum = z.enum(["Low", "Medium", "High"]);

const BatchSchema = z.object({
  leads: z.array(
    z.object({
      name: z.string(),
      phone: z.string().optional().default(""),
      website: z.string().optional().default(""),
      address: z.string().optional().default(""),
      outreach: z.string(),
      lead_score: z.number().min(0).max(100),
      intent: IntentEnum,
    })
  ),
});

const SYSTEM = `You enrich local business leads for outbound sales.
Return ONLY valid JSON with this exact shape:
{ "leads": [ { "name", "phone", "website", "address", "outreach", "lead_score", "intent" } ] }

Field rules:
- "name", "phone", "website", "address": copy from input when present; use "" if unknown. Never invent phone numbers.
- "outreach": short professional email-style opener (3-5 sentences max), personalized with business name and context.
- "lead_score": integer 0-100 from fit/completeness; be conservative when data is thin.
- "intent": one of "Low", "Medium", "High" — buying likelihood from signals in the listing (services match, completeness, local scale).
- No markdown, no text outside the JSON object.`;

export type EnrichedBatchLead = z.infer<typeof BatchSchema>["leads"][number];

/**
 * Returns a JSON string ({ "leads": [...] }). Uses json_object mode; failures yield {"leads":[]}.
 */
export async function batchEnrich(leads: ScrapedLead[]): Promise<string> {
  if (!leads.length) {
    return JSON.stringify({ leads: [] });
  }

  if (isTestMode()) {
    return JSON.stringify({
      leads: leads.map((l, i) => ({
        name: l.name,
        phone: l.phone ?? "",
        website: l.website ?? "",
        address: l.address ?? "",
        lead_score: Math.max(0, 95 - i * 5),
        intent: "High" as const,
        outreach: `Hey ${l.name}, we help local roofing companies get more customers. Want more leads this week?`,
      })),
    });
  }

  const rawKey = process.env.OPENAI_API_KEY;
  const apiKey =
    rawKey && rawKey !== "disabled" && rawKey !== "false" ? rawKey : "";
  if (!apiKey) {
    const fallback = leads.map((l) => ({
      name: l.name,
      phone: l.phone ?? "",
      website: l.website ?? "",
      address: l.address ?? "",
      outreach: `Hi ${l.name} team — we help local ${l.category ?? "service"} businesses streamline growth. Open to a brief call?`,
      lead_score: 40,
      intent: "Low" as const,
    }));
    return JSON.stringify({ leads: fallback });
  }

  try {
    const client = new OpenAI({ apiKey });
    const userPayload = JSON.stringify({ leads }, null, 0);

    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.35,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `Enrich these leads:\n${userPayload}`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content?.trim() ?? "";
    if (!raw) {
      return JSON.stringify({ leads: [] });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return JSON.stringify({ leads: [] });
    }

    const checked = BatchSchema.safeParse(parsed);
    if (!checked.success) {
      return JSON.stringify({ leads: [] });
    }

    return JSON.stringify({ leads: checked.data.leads });
  } catch (e) {
    console.error("batchEnrich failed:", e);
    return JSON.stringify({ leads: [] });
  }
}

/** Safe parse of batchEnrich JSON string → leads array (empty on any failure). */
export function parseBatchEnrichResult(raw: string): EnrichedBatchLead[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      const res = BatchSchema.safeParse({ leads: parsed });
      return res.success ? res.data.leads : [];
    }
    const res = BatchSchema.safeParse(parsed);
    return res.success ? res.data.leads : [];
  } catch {
    return [];
  }
}
