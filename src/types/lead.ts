import { z } from "zod";

/** Strict lead profile shape (API + dashboard). */
export const LeadProfileSchema = z.object({
  contact: z.object({
    name: z.string(),
    title: z.string(),
    email: z.string(),
    phone: z.string(),
    linkedin: z.string(),
    other_profiles: z.array(z.string()),
  }),
  company: z.object({
    name: z.string(),
    domain: z.string(),
    industry: z.string(),
    size: z.string(),
    revenue: z.string(),
    location: z.string(),
    tech_stack: z.array(z.string()),
  }),
  insights: z.object({
    summary: z.string(),
    pain_points: z.array(z.string()),
    goals: z.array(z.string()),
    recent_news: z.array(z.string()),
    competitors: z.array(z.string()),
  }),
  intent: z.object({
    signals: z.array(z.string()),
    score: z.enum(["Low", "Medium", "High"]),
  }),
  outreach: z.object({
    angle: z.string(),
    message: z.string(),
  }),
  confidence_score: z.string(),
  lead_score: z.number().min(0).max(100),
  scoring_rationale: z.string(),
  low_confidence_fields: z.array(z.string()),
});

export type LeadProfile = z.infer<typeof LeadProfileSchema>;

export type LeadInputPayload = {
  raw?: string;
  name?: string;
  email?: string;
  company?: string;
  domain?: string;
  linkedin?: string;
};

export type EnrichmentFacts = {
  user: LeadInputPayload;
  proxycurl?: Record<string, unknown>;
  clearbit?: Record<string, unknown>;
  hunter?: Record<string, unknown>;
  hunterVerify?: Record<string, unknown>;
  snov?: Record<string, unknown>;
  newsArticles?: { title?: string; description?: string; url?: string }[];
  serpSnippets?: string[];
  crunchbase?: Record<string, unknown>;
  fullcontact?: Record<string, unknown>;
};
