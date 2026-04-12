/** Proxycurl (EnrichLayer) LinkedIn profile. */
export async function proxycurlLinkedInProfile(
  profileUrl: string,
  apiKey: string
) {
  const u = new URL("https://nubela.co/proxycurl/api/v2/linkedin");
  u.searchParams.set("url", profileUrl);
  u.searchParams.set("fallback_to_cache", "on-error");
  const res = await fetch(u.toString(), {
    headers: { Authorization: `Bearer ${apiKey}` },
    next: { revalidate: 0 },
  });
  if (!res.ok) return null;
  return res.json() as Promise<Record<string, unknown>>;
}
