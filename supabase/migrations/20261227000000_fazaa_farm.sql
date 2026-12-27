-- Fazaa Farm: people, their farms, and the trees gifted to them.
--
-- Who may do what
--   anyone          read profiles, farms and visible trees
--   farm owner      rename their farm, edit their display name, remove a tree
--   nobody (direct) insert trees: gifts only enter through plant_tree(), which is
--                   callable by the server alone and enforces every abuse limit

create type public.tree_type as enum ('palm', 'lemon', 'orange', 'olive', 'mango');

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 40),
  username    text not null unique check (username ~ '^[a-z0-9](?:[a-z0-9-]{1,22})[a-z0-9]$'),
  farm_url    text not null generated always as ('/f/' || username) stored,
  created_at  timestamptz not null default now()
);

create table public.farms (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null unique references public.profiles (id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 40),
  created_at  timestamptz not null default now()
);

create table public.trees (
  id           uuid primary key default gen_random_uuid(),
  farm_id      uuid not null references public.farms (id) on delete cascade,
  type         public.tree_type not null,
  pos_x        real not null check (pos_x between -64 and 64),
  pos_z        real not null check (pos_z between -64 and 64),
  rotation     real not null default 0,
  sender_name  text not null check (char_length(sender_name) between 2 and 40),
  message      text not null check (char_length(message) between 2 and 280),
  created_at   timestamptz not null default now(),
  removed_at   timestamptz
);
create index trees_by_farm on public.trees (farm_id, created_at) where removed_at is null;

-- Private ledger used only for rate limiting. Visitors' addresses are never
-- stored, only a keyed hash, and rows are pruned after two days.
create table public.gift_ledger (
  id            bigint generated always as identity primary key,
  farm_id       uuid not null references public.farms (id) on delete cascade,
  visitor_hash  text not null,
  content_hash  text not null,
  created_at    timestamptz not null default now()
);
create index gift_ledger_by_visitor on public.gift_ledger (visitor_hash, created_at);
create index gift_ledger_by_farm on public.gift_ledger (farm_id, created_at);

------------------------------------------------------------------ access

alter table public.profiles    enable row level security;
alter table public.farms       enable row level security;
alter table public.trees       enable row level security;
alter table public.gift_ledger enable row level security;

revoke all on public.profiles, public.farms, public.trees, public.gift_ledger from anon, authenticated;
grant select on public.profiles, public.farms, public.trees to anon, authenticated;
grant update (name) on public.profiles to authenticated;
grant update (name) on public.farms to authenticated;

create policy "profiles are public" on public.profiles for select using (true);
create policy "people edit their own name" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "farms are public" on public.farms for select using (true);
create policy "owners rename their farm" on public.farms for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "standing trees are public" on public.trees for select using (removed_at is null);

--------------------------------------------------------------- functions

-- Creates the caller's profile and farm together. One farm per person.
create function public.create_farm(p_name text, p_username text, p_farm_name text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_signed_in';
  end if;
  if exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'farm_exists';
  end if;
  begin
    insert into public.profiles (id, name, username) values (v_uid, p_name, p_username);
  exception when unique_violation then
    raise exception 'username_taken';
  end;
  insert into public.farms (owner_id, name) values (v_uid, p_farm_name);
  return p_username;
end;
$$;

-- Owners may take down an unwelcome gift. The row is kept, hidden from everyone.
create function public.remove_tree(p_tree uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.trees t set removed_at = now()
   from public.farms f
  where t.id = p_tree and t.removed_at is null
    and f.id = t.farm_id and f.owner_id = (select auth.uid());
  return found;
end;
$$;

-- The only way a tree enters a farm.
create function public.plant_tree(
  p_farm uuid, p_type public.tree_type, p_x real, p_z real, p_rotation real,
  p_sender text, p_message text, p_visitor_hash text, p_content_hash text
)
returns public.trees
language plpgsql security definer set search_path = ''
as $$
declare
  v_tree public.trees;
begin
  -- Serialise per visitor and per farm so limits and spacing hold under concurrency.
  perform pg_advisory_xact_lock(hashtextextended(p_visitor_hash, 0));
  perform 1 from public.farms where id = p_farm for update;
  if not found then
    raise exception 'farm_not_found';
  end if;

  delete from public.gift_ledger where created_at < now() - interval '2 days';

  if exists (select 1 from public.gift_ledger
              where farm_id = p_farm and visitor_hash = p_visitor_hash
                and content_hash = p_content_hash and created_at > now() - interval '1 day') then
    raise exception 'duplicate_gift';
  end if;
  if (select count(*) from public.gift_ledger
       where visitor_hash = p_visitor_hash and created_at > now() - interval '10 minutes') >= 5
  or (select count(*) from public.gift_ledger
       where visitor_hash = p_visitor_hash and created_at > now() - interval '1 day') >= 25
  or (select count(*) from public.gift_ledger
       where farm_id = p_farm and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'too_many_gifts';
  end if;

  if exists (select 1 from public.trees
              where farm_id = p_farm and removed_at is null
                and (pos_x - p_x) * (pos_x - p_x) + (pos_z - p_z) * (pos_z - p_z) < 3.1 * 3.1) then
    raise exception 'spot_taken';
  end if;

  insert into public.trees (farm_id, type, pos_x, pos_z, rotation, sender_name, message)
  values (p_farm, p_type, p_x, p_z, p_rotation, p_sender, p_message)
  returning * into v_tree;
  insert into public.gift_ledger (farm_id, visitor_hash, content_hash)
  values (p_farm, p_visitor_hash, p_content_hash);
  return v_tree;
end;
$$;

-- Supabase grants execute on new functions broadly by default; be explicit.
revoke all on function public.create_farm(text, text, text) from public, anon, authenticated;
revoke all on function public.remove_tree(uuid) from public, anon, authenticated;
revoke all on function public.plant_tree(uuid, public.tree_type, real, real, real, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_farm(text, text, text) to authenticated;
grant execute on function public.remove_tree(uuid) to authenticated;
grant execute on function public.plant_tree(uuid, public.tree_type, real, real, real, text, text, text, text) to service_role;
grant select on public.profiles, public.farms, public.trees to service_role;
