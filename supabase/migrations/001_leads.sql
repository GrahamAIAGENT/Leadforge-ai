-- LeadForge AI: leads + enrichment payloads
create extension if not exists "pgcrypto";

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  input jsonb not null default '{}'::jsonb,
  profile jsonb not null
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);

-- RLS on: anon/authenticated need explicit policies. Server inserts use the service role key, which bypasses RLS in Supabase.
alter table public.leads enable row level security;
