/** Clearbit Company API (Bearer or basic — using API key as Bearer). */
export async function clearbitCompanyByDomain(
  domain: string,
  apiKey: string
) {
  const res = await fetch(
    `https://company.clearbit.com/v2/companies/find?domain=${encodeURIComponent(domain)}`,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      next: { revalidate: 0 },
    }
  );
  if (res.status === 404) return null;
  if (!res.ok) return null;
  return res.json() as Promise<Record<string, unknown>>;
}
