/** Scraper + batch demo (no Playwright / no OpenAI for pipeline). */
export function isTestMode() {
  return (
    process.env.TEST_MODE === "true" ||
    process.env.SCRAPER_MOCK === "true" ||
    process.env.DEMO_MODE === "true"
  );
}

/**
 * Full local demo: fake session, skip DB writes that need a real auth user,
 * optional in-memory list when Supabase is not configured.
 */
export function isNoBackendDemo() {
  return isTestMode() || process.env.BYPASS_AUTH === "true";
}
