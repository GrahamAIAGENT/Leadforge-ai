export async function newsApiSearch(
  query: string,
  apiKey: string,
  pageSize = 5
) {
  const u = new URL("https://newsapi.org/v2/everything");
  u.searchParams.set("q", query);
  u.searchParams.set("pageSize", String(pageSize));
  u.searchParams.set("sortBy", "publishedAt");
  u.searchParams.set("language", "en");
  const res = await fetch(u.toString(), {
    headers: { "X-Api-Key": apiKey },
    next: { revalidate: 0 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    articles?: { title?: string; description?: string; url?: string }[];
  };
  return data.articles ?? [];
}
