import OpenAI from "openai";
import { z } from "zod";
import { LeadProfileSchema, type EnrichmentFacts, type LeadProfile } from "@/types/lead";

const SynthesisResultSchema = z.object({
  insights: LeadProfileSchema.shape.insights,
  intent: LeadProfileSchema.shape.intent,
  outreach: LeadProfileSchema.shape.outreach,
  lead_score: LeadProfileSchema.shape.lead_score,
  scoring_rationale: LeadProfileSchema.shape.scoring_rationale,
  confidence_score: LeadProfileSchema.shape.confidence_score,
  low_confidence_fields: LeadProfileSchema.shape.low_confidence_fields,
});

const SYNTHESIS_PROMPT = `You are LeadForge AI. Given FACTS_JSON (from APIs and user input only), produce a JSON object with these keys:
- insights: { summary, pain_points[], goals[], recent_news[], competitors[] }
- intent: { signals[], score: "Low" | "Medium" | "High" }
- outreach: { angle, message } — professional cold email or LinkedIn DM using only verified context; no fabricated numbers.
- lead_score: number 0-100
- scoring_rationale: short explanation
- confidence_score: string, a number 0-100 as text (e.g. "72") reflecting how well FACTS support the profile
- low_confidence_fields: string[] listing which logical areas are weak (e.g. "phone", "revenue", "news")

RULES:
- Never invent emails, phone numbers, or LinkedIn URLs in outreach; you may address the person by name if provided in FACTS.
- Mark confidence low if FACTS are sparse.
- recent_news should summarize or quote themes from provided articles/snippets only; if none, use [].
- competitors: only name competitors if suggested by FACTS/snippets; otherwise [] or general industry peers with caveat in summary.
- intent.signals may include hiring/funding/product hints only when supported by FACTS.
Return ONLY valid JSON, no markdown.`;

export async function synthesizeWithOpenAI(
  facts: EnrichmentFacts,
  contactCompany: Pick<LeadProfile, "contact" | "company">
): Promise<
  Pick<
    LeadProfile,
    | "insights"
    | "intent"
    | "outreach"
    | "lead_score"
    | "scoring_rationale"
    | "confidence_score"
    | "low_confidence_fields"
  >
> {
  const envKey = process.env.OPENAI_API_KEY;
  const apiKey =
    envKey && envKey !== "disabled" && envKey !== "false" ? envKey : undefined;
  if (!apiKey) {
    return {
      insights: {
        summary: "OpenAI API key not configured; add OPENAI_API_KEY for AI insights.",
        pain_points: [],
        goals: [],
        recent_news: [],
        competitors: [],
      },
      intent: { signals: [], score: "Low" },
      outreach: {
        angle: "Enable API keys to generate personalized outreach.",
        message: "",
      },
      lead_score: 0,
      scoring_rationale: "No OpenAI synthesis available.",
      confidence_score: "0",
      low_confidence_fields: ["all_ai_fields"],
    };
  }

  const client = new OpenAI({ apiKey });
  const pc = facts.proxycurl as Record<string, unknown> | undefined;
  const proxycurlSummary = pc
    ? {
        full_name: pc.full_name,
        occupation: pc.occupation,
        headline: pc.headline,
        city: pc.city,
        country_full_name: pc.country_full_name,
        experiences: Array.isArray(pc.experiences)
          ? (pc.experiences as Record<string, unknown>[]).slice(0, 4).map((e) => ({
              title: e.title,
              company: e.company,
              company_domain: e.company_domain,
            }))
          : [],
      }
    : null;

  const factsJson = JSON.stringify(
    {
      user: facts.user,
      providerSnapshots: {
        proxycurlSummary,
        clearbitPresent: Boolean(facts.clearbit),
        hunterPresent: Boolean(facts.hunter),
        hunterVerify: facts.hunterVerify,
        snovPresent: Boolean(facts.snov),
        news: facts.newsArticles,
        serp: facts.serpSnippets,
        crunchbase: facts.crunchbase,
        fullcontactPresent: Boolean(facts.fullcontact),
      },
      resolvedContactCompany: contactCompany,
    },
    null,
    0
  );

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    temperature: 0.35,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYNTHESIS_PROMPT },
      {
        role: "user",
        content: `FACTS_JSON:\n${factsJson}\n\nReturn the JSON object with keys: insights, intent, outreach, lead_score, scoring_rationale, confidence_score, low_confidence_fields.`,
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) {
    throw new Error("OpenAI returned empty content");
  }
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  const merged = {
    insights: parsed.insights as LeadProfile["insights"],
    intent: parsed.intent as LeadProfile["intent"],
    outreach: parsed.outreach as LeadProfile["outreach"],
    lead_score: Number(parsed.lead_score) || 0,
    scoring_rationale: String(parsed.scoring_rationale ?? ""),
    confidence_score: String(parsed.confidence_score ?? "50"),
    low_confidence_fields: Array.isArray(parsed.low_confidence_fields)
      ? (parsed.low_confidence_fields as string[])
      : [],
  };

  const partial = SynthesisResultSchema.safeParse(merged);

  if (!partial.success) {
    return {
      insights: {
        summary: "Model output failed validation; check logs.",
        pain_points: [],
        goals: [],
        recent_news: [],
        competitors: [],
      },
      intent: { signals: [], score: "Low" },
      outreach: { angle: "", message: "" },
      lead_score: 0,
      scoring_rationale: partial.error.message,
      confidence_score: "20",
      low_confidence_fields: ["synthesis"],
    };
  }
  return partial.data;
}
