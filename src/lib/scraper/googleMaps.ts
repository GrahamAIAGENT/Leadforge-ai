import { isTestMode } from "@/lib/dev/testMode";

export type ScrapedLead = {
  name: string;
  phone?: string;
  website?: string;
  address?: string;
  /** Business type, e.g. Roofing, Remodeling */
  category?: string;
};

async function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/**
 * Best-effort Google Maps search scrape via Playwright.
 * `TEST_MODE=true` or `SCRAPER_MOCK=true` → fixed demo leads (no Playwright, no cost).
 * If Playwright throws or returns no rows, returns `[]`.
 */
export async function scrapeGoogleMaps(
  query: string,
  location: string
): Promise<ScrapedLead[]> {
  if (isTestMode()) {
    return [
      {
        name: "Elite Roofing Solutions",
        phone: "(502) 555-0192",
        website: "https://eliteroofing.com",
        address: "123 Main St, Louisville, KY",
        category: "roofing",
      },
      {
        name: "Bluegrass Roof Repair",
        phone: "(502) 555-0148",
        website: "https://bluegrassroofing.com",
        address: "88 Oak Ave, Louisville, KY",
        category: "roofing",
      },
      {
        name: "Kentucky Home Remodelers",
        phone: "(502) 555-0101",
        website: "https://kyremodel.com",
        address: "55 Market St, Louisville, KY",
        category: "remodeling",
      },
    ];
  }

  const q = `${query} ${location}`.trim();
  if (!q) return [];

  try {
    const { chromium } = await import("playwright");
    const browser = await chromium.launch({
      headless: true,
    });
    const page = await browser.newPage();
    const url = `https://www.google.com/maps/search/${encodeURIComponent(q)}`;
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
    await delay(4000);

    await page.mouse.wheel(0, 2000);
    await delay(1500);

    const extracted = await page.evaluate(() => {
      const results: { name: string; address?: string }[] = [];
      const seen = new Set<string>();
      const articles = Array.from(
        document.querySelectorAll('div[role="article"]')
      );
      for (const art of articles) {
        const nameEl =
          art.querySelector("a") ||
          art.querySelector('[role="heading"]') ||
          art.querySelector("div.fontHeadlineSmall");
        const name = nameEl?.textContent?.trim() ?? "";
        if (!name || name.length < 2 || seen.has(name)) continue;
        seen.add(name);
        const addr =
          art.querySelector(".W4Efsd")?.textContent?.trim() ||
          art.querySelector("span[style*='-webkit-line-clamp']")?.textContent?.trim();
        results.push({ name, address: addr });
        if (results.length >= 40) break;
      }
      return results;
    });

    await browser.close();

    if (!extracted.length) {
      return [];
    }

    return extracted.map((r) => ({
      name: r.name,
      address: r.address,
      phone: undefined,
      website: undefined,
      category: undefined,
    }));
  } catch (err) {
    console.error("scrapeGoogleMaps Playwright error (returning empty):", err);
    return [];
  }
}
