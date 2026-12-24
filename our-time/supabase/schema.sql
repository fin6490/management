-- Our Time: shared family data. Everything is prefixed fam_ so it can live beside other apps.
-- Tables have row level security on and no policies: the only way in is through the functions
-- below, and every one needs a secret code (stored here only as a hash).
--
-- A household is either a family (parent is null) or one person's private space inside a family,
-- which has its own code. The family code can't open it.

create table if not exists public.fam_households (
  id uuid primary key default gen_random_uuid(),
  parent uuid references public.fam_households(id) on delete cascade,
  key_hash text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists fam_households_parent on public.fam_households(parent);

create table if not exists public.fam_items (
  household_id uuid not null references public.fam_households(id) on delete cascade,
  id text not null check (length(id) <= 80),
  kind text not null check (kind in ('event','job','settings','busy','workout','shop','meal','dish','private')),
  data jsonb not null,
  updated bigint not null,
  deleted boolean not null default false,
  primary key (household_id, id)
);

-- Private calendar addresses. Never returned to the app.
create table if not exists public.fam_feeds (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.fam_households(id) on delete cascade,
  who text not null check (who in ('a','b','both')),
  url text not null,
  show_titles boolean not null default true,
  synced_at timestamptz
);
create index if not exists fam_feeds_household on public.fam_feeds(household_id);

-- One-time codes that allow a family to be created, so strangers can't use the database or the AI key.
create table if not exists public.fam_setup (code_hash text primary key);

-- Questions put to Claude, counted per family per day.
create table if not exists public.fam_ai_usage (
  household_id uuid not null references public.fam_households(id) on delete cascade,
  day date not null,
  n int not null default 0,
  primary key (household_id, day)
);

alter table public.fam_households enable row level security;
alter table public.fam_items enable row level security;
alter table public.fam_feeds enable row level security;
alter table public.fam_setup enable row level security;
alter table public.fam_ai_usage enable row level security;
revoke all on public.fam_households, public.fam_items, public.fam_feeds, public.fam_setup, public.fam_ai_usage from anon, authenticated;

create or replace function public.fam_hash(p text) returns text
language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;

create or replace function public.fam_household(p_key text) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare h uuid;
begin
  select id into h from public.fam_households where key_hash = public.fam_hash(p_key);
  if h is null then raise exception 'unknown family code'; end if;
  return h;
end $$;

create or replace function public.fam_new(p_parent uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into public.fam_households (parent, key_hash) values (p_parent, public.fam_hash(k));
  return k;
end $$;

create or replace function public.fam_create(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.fam_setup where code_hash = public.fam_hash(p_code);
  if not found then raise exception 'That start link has already been used, or is not right'; end if;
  return public.fam_new(null);
end $$;

-- A private space for whoever holds the family code. Its own code is only ever given to them.
create or replace function public.fam_create_private(p_key text) returns text
language plpgsql security definer set search_path = '' as $$
declare h uuid := public.fam_household(p_key);
begin
  perform 1 from public.fam_households where id = h and parent is null for update;
  if not found then raise exception 'not a family code'; end if;
  if (select count(*) from public.fam_households where parent = h) >= 6 then raise exception 'too many private spaces'; end if;
  return public.fam_new(h);
end $$;

create or replace function public.fam_pull(p_key text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'data', data, 'updated', updated, 'deleted', deleted)), '[]'::jsonb)
    from public.fam_items where household_id = public.fam_household(p_key)
$$;

-- Newest edit wins. Calendar blocks ('busy') are written only by the sync function, and
-- 'private' items can only go in a private space.
create or replace function public.fam_save(p_key text, p_items jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  h uuid := public.fam_household(p_key);
  private boolean := (select parent is not null from public.fam_households where id = h);
begin
  if jsonb_array_length(p_items) > 500 or pg_column_size(p_items) > 1000000 then raise exception 'too much at once'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) x where (x->>'kind' = 'private') <> private) then raise exception 'wrong space'; end if;
  insert into public.fam_items as t (household_id, id, kind, data, updated, deleted)
  select h, x->>'id', x->>'kind', x->'data', (x->>'updated')::bigint, coalesce((x->>'deleted')::boolean, false)
    from jsonb_array_elements(p_items) x
   where x->>'kind' <> 'busy'
  on conflict (household_id, id) do update
     set data = excluded.data, updated = excluded.updated, deleted = excluded.deleted
   where excluded.updated >= t.updated and t.kind <> 'busy';
  -- Deleted things are kept for a while so every phone hears about it, then go for good.
  delete from public.fam_items where household_id = h and deleted
     and updated < (extract(epoch from now()) * 1000)::bigint - 60::bigint * 86400000;
  if (select count(*) from public.fam_items where household_id = h) > 8000 then raise exception 'household is full'; end if;
end $$;

-- Counts one question to Claude against the whole family. Returns how many are left, or -1 if none are.
create or replace function public.fam_ai_use(p_key text, p_cap int) returns int
language plpgsql security definer set search_path = '' as $$
declare h uuid := public.fam_household(p_key); used int;
begin
  select coalesce(parent, id) into h from public.fam_households where id = h;
  insert into public.fam_ai_usage as u (household_id, day, n) values (h, current_date, 1)
  on conflict (household_id, day) do update set n = u.n + 1 where u.n < p_cap
  returning n into used;
  return coalesce(p_cap - used, -1);
end $$;

revoke all on function public.fam_hash(text), public.fam_household(text), public.fam_new(uuid), public.fam_create(text), public.fam_create_private(text),
  public.fam_pull(text), public.fam_save(text, jsonb), public.fam_ai_use(text, int) from public, anon, authenticated;
grant execute on function public.fam_create(text), public.fam_create_private(text), public.fam_pull(text), public.fam_save(text, jsonb) to anon, authenticated;
grant execute on function public.fam_household(text), public.fam_ai_use(text, int) to service_role;
grant all on public.fam_households, public.fam_items, public.fam_feeds, public.fam_setup, public.fam_ai_usage to service_role;
