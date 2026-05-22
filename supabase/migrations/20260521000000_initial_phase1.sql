create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  key_hash text not null,
  key_prefix text not null,
  name text not null default 'Default key',
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  plan text not null default 'free' check (plan in ('free', 'starter', 'pro', 'agency')),
  status text not null default 'free',
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null check (amount <> 0),
  reason text not null,
  endpoint text,
  created_at timestamptz not null default now()
);

create table if not exists public.search_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  api_key_id uuid references public.api_keys(id) on delete set null,
  endpoint text not null,
  domain text,
  status text not null,
  credits_used integer not null default 0 check (credits_used >= 0),
  response_time_ms integer not null default 0 check (response_time_ms >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.contacts_cache (
  id uuid primary key default gen_random_uuid(),
  domain text not null unique,
  company_name text not null,
  contact_data jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  last_verified_at timestamptz,
  constraint contacts_cache_contact_data_array check (jsonb_typeof(contact_data) = 'array')
);

create table if not exists public.suppression_list (
  id uuid primary key default gen_random_uuid(),
  email text,
  domain text,
  reason text not null,
  created_at timestamptz not null default now(),
  constraint suppression_email_or_domain check (email is not null or domain is not null)
);

create unique index if not exists api_keys_key_hash_active_idx
  on public.api_keys (key_hash)
  where revoked_at is null;

create index if not exists api_keys_user_active_idx
  on public.api_keys (user_id, created_at desc)
  where revoked_at is null;

create index if not exists api_keys_user_id_idx
  on public.api_keys (user_id);

create index if not exists subscriptions_user_status_idx
  on public.subscriptions (user_id, status, created_at desc);

create index if not exists subscriptions_customer_idx
  on public.subscriptions (stripe_customer_id);

create index if not exists credit_ledger_user_created_idx
  on public.credit_ledger (user_id, created_at desc);

create unique index if not exists credit_ledger_positive_reason_unique_idx
  on public.credit_ledger (user_id, reason)
  where amount > 0;

create index if not exists search_logs_user_created_idx
  on public.search_logs (user_id, created_at desc);

create index if not exists search_logs_api_key_created_idx
  on public.search_logs (api_key_id, created_at desc);

create index if not exists search_logs_domain_idx
  on public.search_logs (domain);

create index if not exists contacts_cache_domain_idx
  on public.contacts_cache (domain);

create index if not exists suppression_list_email_idx
  on public.suppression_list (lower(email))
  where email is not null;

create index if not exists suppression_list_domain_idx
  on public.suppression_list (lower(domain))
  where domain is not null;

alter table public.profiles enable row level security;
alter table public.api_keys enable row level security;
alter table public.subscriptions enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.search_logs enable row level security;
alter table public.contacts_cache enable row level security;
alter table public.suppression_list enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can view own subscriptions"
  on public.subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can view own credit ledger"
  on public.credit_ledger for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can view own search logs"
  on public.search_logs for select
  to authenticated
  using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated, service_role;

grant select on public.profiles to authenticated;
grant update on public.profiles to authenticated;
grant select on public.subscriptions to authenticated;
grant select on public.credit_ledger to authenticated;
grant select on public.search_logs to authenticated;

grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.api_keys to service_role;
grant select, insert, update, delete on public.subscriptions to service_role;
grant select, insert, update, delete on public.credit_ledger to service_role;
grant select, insert, update, delete on public.search_logs to service_role;
grant select, insert, update, delete on public.contacts_cache to service_role;
grant select, insert, update, delete on public.suppression_list to service_role;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (user_id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name);

  insert into public.subscriptions (user_id, plan, status)
  values (new.id, 'free', 'free')
  on conflict do nothing;

  insert into public.credit_ledger (user_id, amount, reason, endpoint)
  values (new.id, 25, 'free_signup_credits', 'signup')
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.spend_credit(
  p_user_id uuid,
  p_amount integer,
  p_reason text,
  p_endpoint text
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  current_balance integer;
  next_balance integer;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Credit amount must be positive';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_user_id::text));

  select coalesce(sum(amount), 0)
  into current_balance
  from public.credit_ledger
  where user_id = p_user_id;

  if current_balance < p_amount then
    return -1;
  end if;

  next_balance := current_balance - p_amount;

  insert into public.credit_ledger (user_id, amount, reason, endpoint)
  values (p_user_id, -p_amount, p_reason, p_endpoint);

  return next_balance;
end;
$$;

revoke all on function public.spend_credit(uuid, integer, text, text) from anon;
revoke all on function public.spend_credit(uuid, integer, text, text) from authenticated;
grant execute on function public.spend_credit(uuid, integer, text, text) to service_role;

notify pgrst, 'reload schema';
