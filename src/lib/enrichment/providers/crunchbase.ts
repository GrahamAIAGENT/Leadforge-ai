/**
 * Crunchbase Autocomplete API (limited without full org access).
 * Uses basic search when key present.
 */
export async function crunchbaseOrgSearch(
  name: string,
  apiKey: string
): Promise<Record<string, unknown> | null> {
  const u = new URL("https://api.crunchbase.com/v4/data/searches/organizations");
  const body = {
    field_ids: ["identifier", "short_description", "funding_stage", "num_employees_enum"],
    query: [
      {
        type: "predicate",
        field_id: "identifier",
        operator_id: "contains",
        values: [name],
      },
    ],
    limit: 3,
  };
  const res = await fetch(u.toString(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-cb-user-key": apiKey,
    },
    body: JSON.stringify(body),
    next: { revalidate: 0 },
  });
  if (!res.ok) return null;
  return res.json() as Promise<Record<string, unknown>>;
}
