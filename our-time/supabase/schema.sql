-- Our Time: shared family data. Everything is prefixed fam_ so it can live beside other apps.
-- Tables have row level security on and no policies: the only way in is through the functions
-- below, and every one needs the household's secret code (stored here only as a hash).

create table if not exists public.fam_households (
  id uuid primary key default gen_random_uuid(),
  key_hash text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.fam_items (
  household_id uuid not null references public.fam_households(id) on delete cascade,
  id text not null check (length(id) <= 80),
  kind text not null check (kind in ('event','job','settings','busy')),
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

alter table public.fam_households enable row level security;
alter table public.fam_items enable row level security;
alter table public.fam_feeds enable row level security;
revoke all on public.fam_households, public.fam_items, public.fam_feeds from anon, authenticated;

create or replace function public.fam_household(p_key text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare h uuid;
begin
  select id into h from public.fam_households
   where key_hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex');
  if h is null then raise exception 'unknown family code'; end if;
  return h;
end $$;

create or replace function public.fam_create() returns text
language plpgsql security definer set search_path = '' as $$
declare k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  -- This is a private family app: cap households so strangers can't fill the database.
  if (select count(*) from public.fam_households) >= 10 then raise exception 'no more households allowed'; end if;
  insert into public.fam_households (key_hash) values (encode(sha256(convert_to(k, 'UTF8')), 'hex'));
  return k;
end $$;

create or replace function public.fam_pull(p_key text) returns jsonb
language sql security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'data', data, 'updated', updated, 'deleted', deleted)), '[]'::jsonb)
    from public.fam_items where household_id = public.fam_household(p_key)
$$;

-- Newest edit wins. Calendar blocks ('busy') are written only by the sync function.
create or replace function public.fam_save(p_key text, p_items jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare h uuid := public.fam_household(p_key);
begin
  if jsonb_array_length(p_items) > 500 or pg_column_size(p_items) > 1000000 then raise exception 'too much at once'; end if;
  insert into public.fam_items as t (household_id, id, kind, data, updated, deleted)
  select h, x->>'id', x->>'kind', x->'data', (x->>'updated')::bigint, coalesce((x->>'deleted')::boolean, false)
    from jsonb_array_elements(p_items) x
   where x->>'kind' <> 'busy'
  on conflict (household_id, id) do update
     set data = excluded.data, updated = excluded.updated, deleted = excluded.deleted
   where excluded.updated >= t.updated and t.kind <> 'busy';
  if (select count(*) from public.fam_items where household_id = h) > 5000 then raise exception 'household is full'; end if;
end $$;

revoke all on function public.fam_household(text), public.fam_create(), public.fam_pull(text), public.fam_save(text, jsonb) from public, anon, authenticated;
grant execute on function public.fam_create(), public.fam_pull(text), public.fam_save(text, jsonb) to anon, authenticated;
grant execute on function public.fam_household(text) to service_role;
grant all on public.fam_households, public.fam_items, public.fam_feeds to service_role;
