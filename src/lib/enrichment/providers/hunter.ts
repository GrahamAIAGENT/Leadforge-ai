const BASE = "https://api.hunter.io/v2";

export async function hunterDomainSearch(domain: string, apiKey: string) {
  const u = new URL(`${BASE}/domain-search`);
  u.searchParams.set("domain", domain);
  u.searchParams.set("api_key", apiKey);
  const res = await fetch(u.toString(), { next: { revalidate: 0 } });
  if (!res.ok) return null;
  return res.json() as Promise<Record<string, unknown>>;
}

export async function hunterVerifyEmail(email: string, apiKey: string) {
  const u = new URL(`${BASE}/email-verifier`);
  u.searchParams.set("email", email);
  u.searchParams.set("api_key", apiKey);
  const res = await fetch(u.toString(), { next: { revalidate: 0 } });
  if (!res.ok) return null;
  return res.json() as Promise<Record<string, unknown>>;
}
