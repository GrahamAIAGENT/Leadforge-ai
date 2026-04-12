import type { LeadInputPayload } from "@/types/lead";

function pickHunterEmail(
  hunter: Record<string, unknown> | undefined,
  hintName?: string
): string {
  if (!hunter?.data || typeof hunter.data !== "object") return "";
  const data = hunter.data as { emails?: { value?: string; first_name?: string; last_name?: string }[] };
  const emails = data.emails;
  if (!emails?.length) return "";
  if (!hintName) return emails[0]?.value ?? "";
  const lower = hintName.toLowerCase();
  const parts = lower.split(/\s+/).filter(Boolean);
  const first = parts[0];
  const last = parts[parts.length - 1];
  const match = emails.find((e) => {
    const fn = (e.first_name ?? "").toLowerCase();
    const ln = (e.last_name ?? "").toLowerCase();
    if (first && fn.includes(first)) return true;
    if (last && ln.includes(last)) return true;
    return false;
  });
  return (match ?? emails[0])?.value ?? "";
}

export function buildContactAndCompany(
  user: LeadInputPayload,
  proxycurl: Record<string, unknown> | null,
  hunter: Record<string, unknown> | null,
  fullcontact: Record<string, unknown> | null
) {
  const pc = proxycurl ?? {};
  const fullName =
    user.name ||
    (typeof pc.full_name === "string" ? pc.full_name : "") ||
    "";

  const title =
    (typeof pc.occupation === "string" && pc.occupation) ||
    (typeof pc.headline === "string" && pc.headline) ||
    "";

  const hunterEmail = user.email || pickHunterEmail(hunter ?? undefined, fullName);

  const linkedinFromPc =
    typeof pc.public_identifier === "string"
      ? `https://www.linkedin.com/in/${pc.public_identifier}`
      : typeof pc.linkedin_url === "string"
        ? pc.linkedin_url
        : "";

  const email = user.email || hunterEmail;
  const linkedin = user.linkedin || linkedinFromPc;

  let phone = "";
  if (Array.isArray(pc.personal_numbers) && pc.personal_numbers.length) {
    const n = pc.personal_numbers[0];
    if (typeof n === "string") phone = n;
  }

  const other: string[] = [];
  if (fullcontact && typeof fullcontact === "object") {
    const social = (fullcontact as { details?: { twitter?: string } }).details;
    if (social?.twitter) other.push(social.twitter);
  }

  const experiences = Array.isArray(pc.experiences) ? pc.experiences : [];
  const firstExp = experiences[0] as Record<string, unknown> | undefined;
  const companyFromExp =
    typeof firstExp?.company === "string" ? firstExp.company : "";
  const domainFromExp =
    typeof firstExp?.company_domain === "string"
      ? firstExp.company_domain
      : "";

  return {
    contact: {
      name: fullName,
      title,
      email,
      phone,
      linkedin,
      other_profiles: other,
    },
    companyHints: {
      name: user.company || companyFromExp,
      domain: user.domain || domainFromExp,
    },
  };
}

export function mapClearbitToCompany(
  clearbit: Record<string, unknown> | null,
  hints: { name: string; domain: string }
) {
  if (!clearbit) {
    return {
      name: hints.name,
      domain: hints.domain,
      industry: "",
      size: "",
      revenue: "",
      location: "",
      tech_stack: [] as string[],
    };
  }
  const tech = Array.isArray(clearbit.tech)
    ? (clearbit.tech as string[])
    : [];
  const geo = clearbit.geo as { city?: string; country?: string } | undefined;
  const location = [geo?.city, geo?.country].filter(Boolean).join(", ");
  const category = clearbit.category as { industry?: string } | undefined;
  const metrics = clearbit.metrics as {
    employees?: number;
    employeesRange?: string;
    annualRevenue?: number;
  } | undefined;
  const size =
    metrics?.employeesRange ||
    (metrics?.employees != null ? String(metrics.employees) : "") ||
    "";
  const revenue =
    metrics?.annualRevenue != null
      ? String(metrics.annualRevenue)
      : String(
          (clearbit as { estimatedAnnualRevenue?: string })
            .estimatedAnnualRevenue ?? ""
        );
  return {
    name: (clearbit.name as string) || hints.name,
    domain: (clearbit.domain as string) || hints.domain,
    industry: category?.industry || String(clearbit.industry ?? ""),
    size,
    revenue,
    location,
    tech_stack: tech.slice(0, 25),
  };
}
