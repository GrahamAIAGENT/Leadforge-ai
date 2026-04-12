-- Pipeline SaaS leads + preserve legacy enrichment table
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'leads'
      and column_name = 'profile'
  ) then
    alter table public.leads rename to lead_enrichments;
  end if;
end $$;

create table if not exists public.lead_enrichments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  input jsonb not null default '{}'::jsonb,
  profile jsonb not null
);

create index if not exists lead_enrichments_created_at_idx
  on public.lead_enrichments (created_at desc);

alter table public.lead_enrichments enable row level security;

create table if not exists public.leads (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users (id) on delete cascade,
  name text,
  phone text,
  website text,
  address text,
  outreach text,
  lead_score int,
  created_at timestamptz default now()
);

create index if not exists leads_user_created_idx
  on public.leads (user_id, created_at desc);

alter table public.leads enable row level security;
