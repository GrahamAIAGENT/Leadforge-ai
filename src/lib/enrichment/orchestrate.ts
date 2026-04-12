import { normalizeLeadInput } from "@/lib/parse-input";
import type { EnrichmentFacts, LeadInputPayload, LeadProfile } from "@/types/lead";
import { buildContactAndCompany, mapClearbitToCompany } from "./build-contact-company";
import { clearbitCompanyByDomain } from "./providers/clearbit";
import { crunchbaseOrgSearch } from "./providers/crunchbase";
import { fullContactPersonEnrich } from "./providers/fullcontact";
import { hunterDomainSearch, hunterVerifyEmail } from "./providers/hunter";
import { newsApiSearch } from "./providers/newsapi";
import { proxycurlLinkedInProfile } from "./providers/proxycurl";
import { extractOrganicSnippets, serpApiSearch } from "./providers/serpapi";
import { snovDomainEmails } from "./providers/snov";
import { synthesizeWithOpenAI } from "./synthesize";

async function parallelEnrich(user: LeadInputPayload): Promise<EnrichmentFacts> {
  const domain = user.domain?.replace(/^www\./, "") ?? "";
  const hunterKey = process.env.HUNTER_API_KEY;
  const clearbitKey = process.env.CLEARBIT_API_KEY;
  const proxycurlKey = process.env.PROXYCURL_API_KEY;
  const newsKey = process.env.NEWSAPI_KEY;
  const serpKey = process.env.SERPAPI_API_KEY;
  const crunchKey = process.env.CRUNCHBASE_API_KEY;
  const snovToken = process.env.SNOV_ACCESS_TOKEN;
  const fullContactKey = process.env.FULLCONTACT_API_KEY;

  const [
    proxycurl,
    clearbit,
    hunter,
    hunterVerify,
    newsArticles,
    serp,
    crunchbase,
    snov,
    fullcontact,
  ] = await Promise.all([
    user.linkedin && proxycurlKey
      ? proxycurlLinkedInProfile(user.linkedin, proxycurlKey)
      : Promise.resolve(null),
    domain && clearbitKey
      ? clearbitCompanyByDomain(domain, clearbitKey)
      : Promise.resolve(null),
    domain && hunterKey
      ? hunterDomainSearch(domain, hunterKey)
      : Promise.resolve(null),
    user.email && hunterKey
      ? hunterVerifyEmail(user.email, hunterKey)
      : Promise.resolve(null),
    (user.company || domain) && newsKey
      ? newsApiSearch(user.company || domain, newsKey)
      : Promise.resolve(null),
    (user.company || domain) && serpKey
      ? serpApiSearch(
          `${user.company || domain} funding OR raised OR Series OR product launch`,
          serpKey
        )
      : Promise.resolve(null),
    user.company && crunchKey
      ? crunchbaseOrgSearch(user.company, crunchKey)
      : Promise.resolve(null),
    domain && snovToken
      ? snovDomainEmails(domain, snovToken)
      : Promise.resolve(null),
    user.email && fullContactKey
      ? fullContactPersonEnrich(user.email, fullContactKey)
      : Promise.resolve(null),
  ]);

  const serpSnippets = serp ? extractOrganicSnippets(serp) : [];

  return {
    user,
    proxycurl: proxycurl ?? undefined,
    clearbit: clearbit ?? undefined,
    hunter: hunter ?? undefined,
    hunterVerify: hunterVerify ?? undefined,
    snov: snov ?? undefined,
    newsArticles: newsArticles ?? undefined,
    serpSnippets,
    crunchbase: crunchbase ?? undefined,
    fullcontact: fullcontact ?? undefined,
  };
}

function augmentConfidenceFromSources(
  profile: LeadProfile,
  facts: EnrichmentFacts
): LeadProfile {
  let base = Number.parseInt(profile.confidence_score, 10);
  if (Number.isNaN(base)) base = 45;

  const boosts: string[] = [];
  if (facts.clearbit) {
    base += 8;
    boosts.push("clearbit");
  }
  if (facts.proxycurl) {
    base += 10;
    boosts.push("proxycurl");
  }
  if (facts.hunterVerify) {
    const status = (facts.hunterVerify.data as { result?: string } | undefined)?.result;
    if (status === "deliverable") base += 8;
  }
  if (facts.newsArticles?.length) base += 5;
  if (facts.serpSnippets?.length) base += 4;
  if (facts.crunchbase) base += 4;
  if (facts.fullcontact) base += 4;

  if (!profile.contact.email) {
    base = Math.min(base, 55);
    profile.low_confidence_fields = [
      ...new Set([...profile.low_confidence_fields, "email"]),
    ];
  }
  if (!profile.contact.linkedin) {
    profile.low_confidence_fields = [
      ...new Set([...profile.low_confidence_fields, "linkedin"]),
    ];
  }

  base = Math.min(96, Math.max(0, base));
  return {
    ...profile,
    confidence_score: String(Math.round(base)),
  };
}

export async function enrichLead(input: LeadInputPayload): Promise<LeadProfile> {
  const user = normalizeLeadInput(input);
  const facts = await parallelEnrich(user);

  const { contact, companyHints } = buildContactAndCompany(
    user,
    (facts.proxycurl as Record<string, unknown> | null) ?? null,
    (facts.hunter as Record<string, unknown> | null) ?? null,
    (facts.fullcontact as Record<string, unknown> | null) ?? null
  );

  const company = mapClearbitToCompany(
    (facts.clearbit as Record<string, unknown> | null) ?? null,
    companyHints
  );

  const contactCompany = { contact, company };
  const ai = await synthesizeWithOpenAI(facts, contactCompany);

  const profile: LeadProfile = {
    contact,
    company,
    ...ai,
    low_confidence_fields: ai.low_confidence_fields ?? [],
  };

  return augmentConfidenceFromSources(profile, facts);
}
