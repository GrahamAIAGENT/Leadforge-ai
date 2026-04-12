import type { PipelineLeadRow } from "@/types/pipeline";

export const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";

/** Static rows for GET /api/leads when Supabase is off (matches default mock scrape + enrich). */
export function getDemoPipelineLeadRows(): PipelineLeadRow[] {
  const t = new Date().toISOString();
  return [
    {
      id: "demo-lead-0",
      user_id: DEMO_USER_ID,
      name: "Elite Roofing Solutions",
      phone: "(502) 555-0192",
      website: "https://eliteroofing.com",
      address: "123 Main St, Louisville, KY",
      outreach:
        "Hey Elite Roofing Solutions, we help local roofing companies get more customers. Want more leads this week?",
      lead_score: 95,
      intent: "High",
      created_at: t,
    },
    {
      id: "demo-lead-1",
      user_id: DEMO_USER_ID,
      name: "Bluegrass Roof Repair",
      phone: "(502) 555-0148",
      website: "https://bluegrassroofing.com",
      address: "88 Oak Ave, Louisville, KY",
      outreach:
        "Hey Bluegrass Roof Repair, we help local roofing companies get more customers. Want more leads this week?",
      lead_score: 90,
      intent: "High",
      created_at: t,
    },
    {
      id: "demo-lead-2",
      user_id: DEMO_USER_ID,
      name: "Kentucky Home Remodelers",
      phone: "(502) 555-0101",
      website: "https://kyremodel.com",
      address: "55 Market St, Louisville, KY",
      outreach:
        "Hey Kentucky Home Remodelers, we help local roofing companies get more customers. Want more leads this week?",
      lead_score: 85,
      intent: "High",
      created_at: t,
    },
  ];
}
