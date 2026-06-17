create extension if not exists pgcrypto;

create table if not exists public.dataset_import_batches (
  id uuid primary key default gen_random_uuid(),
  source_file text not null unique,
  source_sheet text not null,
  row_count integer,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.budget_requests (
  id uuid primary key default gen_random_uuid(),
  import_batch_id uuid references public.dataset_import_batches(id) on delete set null,
  test_id text not null unique,
  request_type text not null check (request_type in ('기존', '신규')),
  headquarters text,
  team_business_unit text,
  department_code text,
  department_name text,
  owner_name text,
  work_name text not null,
  work_description text,
  account_code text,
  account_name text,
  p_price numeric(18, 2),
  q_quantity numeric(18, 2),
  f_frequency numeric(18, 2),
  requested_amount numeric(18, 2),
  prior_budget_gap numeric(18, 2),
  prior_actual_gap numeric(18, 2),
  budget_detail text,
  expected_effect_kpi text,
  actual_2024 numeric(18, 2),
  planned_2025 numeric(18, 2),
  plan_detail_2025 text,
  actual_jan_aug_2025 numeric(18, 2),
  actual_sep_dec_2025 numeric(18, 2),
  forecast_2025 numeric(18, 2),
  plan_gap_2025 numeric(18, 2),
  actual_detail_2025 text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.finance_reviews (
  id uuid primary key default gen_random_uuid(),
  budget_request_id uuid not null references public.budget_requests(id) on delete cascade,
  review_p_price numeric(18, 2),
  review_q_quantity numeric(18, 2),
  review_f_frequency numeric(18, 2),
  deliberated_amount numeric(18, 2),
  notified_amount numeric(18, 2),
  monthly_distribution_amount numeric(18, 2),
  support_team_reserved_amount numeric(18, 2),
  high_probability_amount numeric(18, 2),
  support_team_buffer_amount numeric(18, 2),
  review_comment text,
  review_decision text check (review_decision in ('수용', '삭감지급', '거절', '추가확인')),
  vs_prior_budget text,
  vs_prior_actual text,
  vs_requested_amount text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (budget_request_id)
);

create table if not exists public.dataset_summary_metrics (
  id uuid primary key default gen_random_uuid(),
  import_batch_id uuid references public.dataset_import_batches(id) on delete cascade,
  metric_name text not null,
  metric_value_numeric numeric(18, 2),
  metric_value_text text,
  created_at timestamptz not null default now(),
  unique (import_batch_id, metric_name)
);

create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  import_batch_id uuid references public.dataset_import_batches(id) on delete set null,
  run_name text not null,
  source_file text not null,
  model_name text,
  rules_version text,
  run_status text not null default 'queued' check (run_status in ('queued', 'running', 'completed', 'failed')),
  started_at timestamptz,
  finished_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_results (
  id uuid primary key default gen_random_uuid(),
  agent_run_id uuid not null references public.agent_runs(id) on delete cascade,
  budget_request_id uuid not null references public.budget_requests(id) on delete cascade,
  routed_request_type text not null,
  ai_review_level text not null,
  review_route text not null,
  risk_score numeric(5, 2),
  decision_basis text,
  growth_basis text,
  generated_questions jsonb not null default '[]'::jsonb,
  briefing_markdown text,
  matched_review_decision text,
  matches_review_decision boolean,
  created_at timestamptz not null default now(),
  unique (agent_run_id, budget_request_id)
);

create table if not exists public.workflow_events (
  id uuid primary key default gen_random_uuid(),
  budget_request_id uuid not null references public.budget_requests(id) on delete cascade,
  agent_run_id uuid references public.agent_runs(id) on delete set null,
  event_type text not null,
  event_status text,
  actor_type text,
  actor_name text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_budget_requests_updated_at on public.budget_requests;
create trigger trg_budget_requests_updated_at
before update on public.budget_requests
for each row execute function public.set_updated_at();

drop trigger if exists trg_finance_reviews_updated_at on public.finance_reviews;
create trigger trg_finance_reviews_updated_at
before update on public.finance_reviews
for each row execute function public.set_updated_at();

alter table public.dataset_import_batches enable row level security;
alter table public.budget_requests enable row level security;
alter table public.finance_reviews enable row level security;
alter table public.dataset_summary_metrics enable row level security;
alter table public.agent_runs enable row level security;
alter table public.agent_results enable row level security;
alter table public.workflow_events enable row level security;

create policy "Authenticated users can read import batches"
on public.dataset_import_batches
for select
to authenticated
using (true);

create policy "Authenticated users can read budget requests"
on public.budget_requests
for select
to authenticated
using (true);

create policy "Authenticated users can read finance reviews"
on public.finance_reviews
for select
to authenticated
using (true);

create policy "Authenticated users can read dataset summary metrics"
on public.dataset_summary_metrics
for select
to authenticated
using (true);

create policy "Authenticated users can read agent runs"
on public.agent_runs
for select
to authenticated
using (true);

create policy "Authenticated users can read agent results"
on public.agent_results
for select
to authenticated
using (true);

create policy "Authenticated users can read workflow events"
on public.workflow_events
for select
to authenticated
using (true);
