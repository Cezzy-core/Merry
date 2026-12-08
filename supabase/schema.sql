create extension if not exists pgcrypto;

create table public.secret_santa_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  host_name text not null,
  host_email text not null,
  management_token_hash text not null,
  spending_limit numeric(10, 2),
  currency text not null default 'USD',
  draw_date date,
  message text,
  joining_open boolean not null default true,
  draw_complete boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.secret_santa_participants (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.secret_santa_groups(id) on delete cascade,
  name text not null,
  email text not null,
  wishlist text,
  access_token_hash text not null,
  created_at timestamptz not null default now(),
  unique (group_id, id)
);

create unique index secret_santa_participant_email_unique
  on public.secret_santa_participants (group_id, lower(email));

create table public.secret_santa_assignments (
  group_id uuid not null references public.secret_santa_groups(id) on delete cascade,
  giver_id uuid not null,
  recipient_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (group_id, giver_id),
  unique (group_id, recipient_id),
  foreign key (group_id, giver_id)
    references public.secret_santa_participants(group_id, id) on delete cascade,
  foreign key (group_id, recipient_id)
    references public.secret_santa_participants(group_id, id) on delete cascade,
  check (giver_id <> recipient_id)
);

create table public.secret_santa_rate_limits (
  bucket_key text primary key,
  window_started_at timestamptz not null,
  hits integer not null
);

alter table public.secret_santa_groups enable row level security;
alter table public.secret_santa_participants enable row level security;
alter table public.secret_santa_assignments enable row level security;
alter table public.secret_santa_rate_limits enable row level security;

revoke all on public.secret_santa_groups, public.secret_santa_participants,
  public.secret_santa_assignments, public.secret_santa_rate_limits
  from anon, authenticated;
grant all on public.secret_santa_groups, public.secret_santa_participants,
  public.secret_santa_assignments, public.secret_santa_rate_limits
  to service_role;

create or replace function public.create_secret_santa_group(
  p_id uuid,
  p_name text,
  p_host_name text,
  p_host_email text,
  p_management_token_hash text,
  p_spending_limit numeric,
  p_currency text,
  p_draw_date date,
  p_message text,
  p_host_participates boolean,
  p_participant_id uuid,
  p_participant_token_hash text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.secret_santa_groups (
    id, name, host_name, host_email, management_token_hash,
    spending_limit, currency, draw_date, message
  ) values (
    p_id, p_name, p_host_name, lower(p_host_email), p_management_token_hash,
    p_spending_limit, p_currency, p_draw_date, p_message
  );

  if p_host_participates then
    insert into public.secret_santa_participants (
      id, group_id, name, email, access_token_hash
    ) values (
      p_participant_id, p_id, p_host_name, lower(p_host_email), p_participant_token_hash
    );
  end if;

  return p_id;
end;
$$;

create or replace function public.complete_secret_santa_draw(
  p_group_id uuid,
  p_pairs jsonb,
  p_token_hashes jsonb
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
  v_pairs_count integer;
begin
  perform 1
  from public.secret_santa_groups
  where id = p_group_id
  for update;

  if not found then
    raise exception 'GROUP_NOT_FOUND';
  end if;

  if exists (
    select 1 from public.secret_santa_groups
    where id = p_group_id and draw_complete
  ) then
    raise exception 'DRAW_ALREADY_COMPLETE';
  end if;

  select count(*) into v_count
  from public.secret_santa_participants where group_id = p_group_id;
  select count(*) into v_pairs_count from jsonb_array_elements(p_pairs);

  if v_count < 3 then
    raise exception 'NOT_ENOUGH_PARTICIPANTS';
  end if;
  if v_pairs_count <> v_count then
    raise exception 'INVALID_DRAW';
  end if;
  if jsonb_array_length(p_token_hashes) <> v_count then
    raise exception 'INVALID_DRAW';
  end if;
  if (
    select count(distinct token.participant_id)
    from jsonb_to_recordset(p_token_hashes) as token(participant_id uuid, access_token_hash text)
  ) <> v_count or exists (
    select 1
    from jsonb_to_recordset(p_token_hashes) as token(participant_id uuid, access_token_hash text)
    left join public.secret_santa_participants participant
      on participant.id = token.participant_id and participant.group_id = p_group_id
    where participant.id is null or token.access_token_hash is null
  ) then
    raise exception 'INVALID_DRAW';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_pairs) as pair(giver_id uuid, recipient_id uuid)
    left join public.secret_santa_participants giver
      on giver.id = pair.giver_id and giver.group_id = p_group_id
    left join public.secret_santa_participants recipient
      on recipient.id = pair.recipient_id and recipient.group_id = p_group_id
    where giver.id is null or recipient.id is null or pair.giver_id = pair.recipient_id
  ) then
    raise exception 'INVALID_DRAW';
  end if;
  if (
    select count(distinct pair.giver_id)
    from jsonb_to_recordset(p_pairs) as pair(giver_id uuid, recipient_id uuid)
  ) <> v_count or (
    select count(distinct pair.recipient_id)
    from jsonb_to_recordset(p_pairs) as pair(giver_id uuid, recipient_id uuid)
  ) <> v_count then
    raise exception 'INVALID_DRAW';
  end if;
  insert into public.secret_santa_assignments (group_id, giver_id, recipient_id)
  select p_group_id, pair.giver_id, pair.recipient_id
  from jsonb_to_recordset(p_pairs) as pair(giver_id uuid, recipient_id uuid);

  update public.secret_santa_participants participant
  set access_token_hash = token.access_token_hash
  from jsonb_to_recordset(p_token_hashes) as token(participant_id uuid, access_token_hash text)
  where participant.id = token.participant_id and participant.group_id = p_group_id;

  update public.secret_santa_groups
  set draw_complete = true, joining_open = false
  where id = p_group_id;
end;
$$;

create or replace function public.join_secret_santa_group(
  p_participant_id uuid,
  p_group_id uuid,
  p_name text,
  p_email text,
  p_wishlist text,
  p_access_token_hash text
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_open boolean;
  v_count integer;
begin
  select joining_open into v_open
  from public.secret_santa_groups
  where id = p_group_id
  for update;
  if not found then
    raise exception 'GROUP_NOT_FOUND';
  end if;
  if not v_open then
    raise exception 'JOINING_CLOSED';
  end if;

  if exists (
    select 1 from public.secret_santa_participants
    where group_id = p_group_id and lower(email) = lower(p_email)
  ) then
    return false;
  end if;

  select count(*) into v_count
  from public.secret_santa_participants where group_id = p_group_id;
  if v_count >= 100 then
    raise exception 'GROUP_FULL';
  end if;

  insert into public.secret_santa_participants (
    id, group_id, name, email, wishlist, access_token_hash
  ) values (
    p_participant_id, p_group_id, p_name, lower(p_email), p_wishlist, p_access_token_hash
  );
  return true;
end;
$$;

create or replace function public.remove_secret_santa_participant(
  p_group_id uuid,
  p_participant_id uuid
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_draw_complete boolean;
begin
  select draw_complete into v_draw_complete
  from public.secret_santa_groups
  where id = p_group_id
  for update;
  if not found then
    raise exception 'GROUP_NOT_FOUND';
  end if;
  if v_draw_complete then
    raise exception 'DRAW_ALREADY_COMPLETE';
  end if;

  delete from public.secret_santa_participants
  where id = p_participant_id and group_id = p_group_id;
  return found;
end;
$$;

create or replace function public.rotate_secret_santa_participant_token(
  p_group_id uuid,
  p_participant_id uuid,
  p_access_token_hash text
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_draw_complete boolean;
begin
  select draw_complete into v_draw_complete
  from public.secret_santa_groups
  where id = p_group_id
  for update;
  if not found then
    raise exception 'GROUP_NOT_FOUND';
  end if;

  update public.secret_santa_participants
  set access_token_hash = p_access_token_hash
  where id = p_participant_id and group_id = p_group_id;
  if not found then
    raise exception 'PARTICIPANT_NOT_FOUND';
  end if;

  return v_draw_complete;
end;
$$;

create or replace function public.update_secret_santa_wishlist(
  p_access_token_hash text,
  p_wishlist text
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_group_id uuid;
  v_draw_complete boolean;
begin
  select group_id into v_group_id
  from public.secret_santa_participants
  where access_token_hash = p_access_token_hash;
  if not found then
    return false;
  end if;

  select draw_complete into v_draw_complete
  from public.secret_santa_groups
  where id = v_group_id
  for update;
  if v_draw_complete then
    raise exception 'WISHLIST_LOCKED';
  end if;

  update public.secret_santa_participants
  set wishlist = p_wishlist
  where group_id = v_group_id and access_token_hash = p_access_token_hash;
  return found;
end;
$$;

create or replace function public.consume_secret_santa_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_hits integer;
begin
  insert into public.secret_santa_rate_limits (bucket_key, window_started_at, hits)
  values (p_bucket_key, now(), 1)
  on conflict (bucket_key) do update
  set
    hits = case
      when public.secret_santa_rate_limits.window_started_at
        <= now() - make_interval(secs => p_window_seconds) then 1
      else public.secret_santa_rate_limits.hits + 1
    end,
    window_started_at = case
      when public.secret_santa_rate_limits.window_started_at
        <= now() - make_interval(secs => p_window_seconds) then now()
      else public.secret_santa_rate_limits.window_started_at
    end
  returning hits into v_hits;

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.create_secret_santa_group(
  uuid, text, text, text, text, numeric, text, date, text, boolean, uuid, text
) from public, anon, authenticated;
revoke all on function public.complete_secret_santa_draw(uuid, jsonb, jsonb)
  from public, anon, authenticated;
revoke all on function public.join_secret_santa_group(uuid, uuid, text, text, text, text)
  from public, anon, authenticated;
revoke all on function public.remove_secret_santa_participant(uuid, uuid)
  from public, anon, authenticated;
revoke all on function public.rotate_secret_santa_participant_token(uuid, uuid, text)
  from public, anon, authenticated;
revoke all on function public.update_secret_santa_wishlist(text, text)
  from public, anon, authenticated;
revoke all on function public.consume_secret_santa_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.create_secret_santa_group(
  uuid, text, text, text, text, numeric, text, date, text, boolean, uuid, text
) to service_role;
grant execute on function public.complete_secret_santa_draw(uuid, jsonb, jsonb)
  to service_role;
grant execute on function public.join_secret_santa_group(uuid, uuid, text, text, text, text)
  to service_role;
grant execute on function public.remove_secret_santa_participant(uuid, uuid)
  to service_role;
grant execute on function public.rotate_secret_santa_participant_token(uuid, uuid, text)
  to service_role;
grant execute on function public.update_secret_santa_wishlist(text, text)
  to service_role;
grant execute on function public.consume_secret_santa_rate_limit(text, integer, integer)
  to service_role;
