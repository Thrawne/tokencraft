-- TokenCraft accounts: each person's design systems, synced between their browsers,
-- plus live share links. Run once in the Supabase SQL editor (or `supabase db push`).

-- One row per design system. `data` is the whole DesignSystem JSON, exactly as the app
-- stores it locally. Deleting keeps a tombstone (deleted_at, data cleared) so other
-- browsers learn about the delete on their next sync.
create table if not exists public.systems (
  id uuid primary key,
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data jsonb,
  updated_at timestamptz not null,
  deleted_at timestamptz
);

create index if not exists systems_owner_idx on public.systems (owner);

alter table public.systems enable row level security;

drop policy if exists "Own systems only" on public.systems;
create policy "Own systems only" on public.systems
  for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()));

-- Save a system only if it is at least as new as what's stored (a tombstone included),
-- so an older copy in another browser can never overwrite newer work or undo a later
-- delete. Returns the stored updated_at, or nothing if the stored copy was newer.
-- Runs as the caller, so the row policy above still applies.
create or replace function public.save_system(p_id uuid, p_data jsonb, p_updated_at timestamptz)
returns timestamptz
language sql
security invoker
set search_path = ''
as $$
  insert into public.systems as s (id, data, updated_at, deleted_at)
  values (p_id, p_data, p_updated_at, null)
  on conflict (id) do update
    set data = excluded.data, updated_at = excluded.updated_at, deleted_at = null
    where s.updated_at <= excluded.updated_at
  returning updated_at;
$$;

-- Delete: keep a tombstone (no data) so other browsers remove it too. Skipped if the
-- system was edited elsewhere after this delete, so newer work is never lost.
create or replace function public.delete_system(p_id uuid, p_deleted_at timestamptz)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  with gone as (
    update public.systems
      set data = null, deleted_at = p_deleted_at, updated_at = p_deleted_at
      where id = p_id and updated_at <= p_deleted_at
      returning 1
  )
  select exists (select 1 from gone);
$$;

-- Live share links: a short id that always shows the latest saved version of a system.
create table if not exists public.shares (
  id text primary key,
  system_id uuid not null references public.systems (id) on delete cascade,
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists shares_system_idx on public.shares (system_id);

alter table public.shares enable row level security;

drop policy if exists "Own shares only" on public.shares;
create policy "Own shares only" on public.shares
  for all to authenticated
  using (owner = (select auth.uid()))
  with check (
    owner = (select auth.uid())
    and exists (select 1 from public.systems s where s.id = system_id and s.owner = (select auth.uid()))
  );

-- What a viewer sees: the shared system's name, config and last edit. Nothing else
-- (no owner, no other systems). The only way anyone reads another person's data.
create or replace function public.get_shared_system(p_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'name', s.data ->> 'name',
    'config', s.data -> 'config',
    'updatedAt', s.updated_at
  )
  from public.shares sh
  join public.systems s on s.id = sh.system_id
  where sh.id = p_id and s.deleted_at is null and s.data is not null;
$$;

revoke all on function public.get_shared_system(text) from public;
grant execute on function public.get_shared_system(text) to anon, authenticated;
revoke all on function public.save_system(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.save_system(uuid, jsonb, timestamptz) to authenticated;
revoke all on function public.delete_system(uuid, timestamptz) from public, anon;
grant execute on function public.delete_system(uuid, timestamptz) to authenticated;
