export async function serpApiSearch(query: string, apiKey: string) {
  const u = new URL("https://serpapi.com/search.json");
  u.searchParams.set("engine", "google");
  u.searchParams.set("q", query);
  u.searchParams.set("api_key", apiKey);
  const res = await fetch(u.toString(), { next: { revalidate: 0 } });
  if (!res.ok) return null;
  return res.json() as Promise<Record<string, unknown>>;
}

export function extractOrganicSnippets(serp: Record<string, unknown>): string[] {
  const organic = serp.organic_results as
    | { snippet?: string; title?: string }[]
    | undefined;
  if (!organic?.length) return [];
  return organic
    .slice(0, 6)
    .map((o) => [o.title, o.snippet].filter(Boolean).join(" — "))
    .filter(Boolean);
}
