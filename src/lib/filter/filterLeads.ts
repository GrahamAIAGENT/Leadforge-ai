import type { ScrapedLead } from "@/lib/scraper/googleMaps";

function normalizeKey(lead: ScrapedLead) {
  return `${lead.name.toLowerCase().trim()}|${(lead.address ?? "").toLowerCase().trim()}`;
}

/** Dedupe and drop empty names. */
export function filterLeads(leads: ScrapedLead[]): ScrapedLead[] {
  const out: ScrapedLead[] = [];
  const seen = new Set<string>();
  for (const lead of leads) {
    const name = lead.name?.trim();
    if (!name) continue;
    const key = normalizeKey({ ...lead, name });
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...lead, name });
  }
  return out;
}
