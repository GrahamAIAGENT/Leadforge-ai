export type PipelineLeadRow = {
  id: string;
  user_id: string | null;
  name: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  outreach: string | null;
  lead_score: number | null;
  intent: string | null;
  created_at: string;
};
