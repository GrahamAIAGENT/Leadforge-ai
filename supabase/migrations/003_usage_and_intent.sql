-- Daily pipeline run limits + buyer intent on saved leads
create table if not exists public.usage_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  run_at timestamptz not null default now(),
  kind text not null default 'pipeline_run'
);

create index if not exists usage_logs_user_run_at_idx
  on public.usage_logs (user_id, run_at desc);

alter table public.usage_logs enable row level security;

alter table public.leads
  add column if not exists intent text;
