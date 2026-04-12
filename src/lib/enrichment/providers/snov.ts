/** Snov.io domain emails (requires access token from OAuth or legacy API). */
export async function snovDomainEmails(domain: string, accessToken: string) {
  const u = new URL("https://api.snov.io/v2/domain-emails-with-info");
  u.searchParams.set("domain", domain);
  u.searchParams.set("access_token", accessToken);
  const res = await fetch(u.toString(), { next: { revalidate: 0 } });
  if (!res.ok) return null;
  return res.json() as Promise<Record<string, unknown>>;
}
