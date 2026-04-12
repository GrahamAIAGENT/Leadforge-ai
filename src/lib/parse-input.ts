import type { LeadInputPayload } from "@/types/lead";

const EMAIL_RE =
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const LINKEDIN_RE =
  /https?:\/\/(www\.)?linkedin\.com\/(in|company)\/[\w%-]+\/?/i;
const DOMAIN_RE =
  /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}\b/i;

function normalizeDomain(d: string): string {
  return d.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split("/")[0];
}

/**
 * Merge explicit fields with heuristics from a single free-text line.
 */
export function normalizeLeadInput(input: LeadInputPayload): LeadInputPayload {
  const raw = [input.raw, input.name, input.company]
    .filter(Boolean)
    .join(" ")
    .trim();

  let email = input.email?.trim() || "";
  let linkedin = input.linkedin?.trim() || "";
  let domain = input.domain?.trim() || "";
  let name = input.name?.trim() || "";
  let company = input.company?.trim() || "";

  const blob = raw || "";

  if (!email) {
    const m = blob.match(EMAIL_RE);
    if (m) email = m[0];
  }
  if (!linkedin) {
    const m = blob.match(LINKEDIN_RE);
    if (m) linkedin = m[0];
  }
  if (!domain) {
    const m = blob.match(DOMAIN_RE);
    if (m && !EMAIL_RE.test(m[0])) domain = normalizeDomain(m[0]);
  }
  if (email && !domain) {
    const part = email.split("@")[1];
    if (part) domain = normalizeDomain(part);
  }

  if (!name && blob && !LINKEDIN_RE.test(blob)) {
    const beforeComma = blob.split(",")[0]?.trim() ?? "";
    const looksLikePerson =
      beforeComma.length > 2 &&
      beforeComma.length < 80 &&
      !beforeComma.includes("http");
    if (looksLikePerson) name = beforeComma;
  }

  if (!company && blob.toLowerCase().includes(" at ")) {
    const idx = blob.toLowerCase().indexOf(" at ");
    const after = blob.slice(idx + 4).trim();
    company = after.split(/[,\n]/)[0]?.trim() || company;
  }

  return {
    raw: input.raw,
    name,
    email,
    company,
    domain,
    linkedin,
  };
}
