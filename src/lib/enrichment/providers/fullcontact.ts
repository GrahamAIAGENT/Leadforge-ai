/** FullContact Person Enrich (email or social). */
export async function fullContactPersonEnrich(
  email: string,
  apiKey: string
) {
  const res = await fetch("https://api.fullcontact.com/v3/person.enrich", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
    next: { revalidate: 0 },
  });
  if (!res.ok) return null;
  return res.json() as Promise<Record<string, unknown>>;
}
