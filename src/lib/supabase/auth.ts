import type { User } from "@supabase/supabase-js";
import { DEMO_USER_ID } from "@/lib/dev/demoLeads";
import { isNoBackendDemo } from "@/lib/dev/testMode";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const DEMO_USER = {
  id: DEMO_USER_ID,
  email: "demo@local.com",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
  role: "authenticated",
  updated_at: new Date().toISOString(),
} as User;

/**
 * Returns the authenticated Supabase user from cookies.
 * In demo mode (`TEST_MODE`, `DEMO_MODE`, `SCRAPER_MOCK`, or `BYPASS_AUTH`), returns a stable local user so APIs work without Supabase login.
 */
export async function getSessionUser(): Promise<User | null> {
  if (isNoBackendDemo()) {
    return DEMO_USER;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) return null;
  return user;
}
