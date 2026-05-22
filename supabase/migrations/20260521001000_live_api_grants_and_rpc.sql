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
