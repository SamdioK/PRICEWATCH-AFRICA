-- Store only the latest voluntarily shared device location.
-- Coordinates are private to the authenticated owner and are not available to other users.
create table if not exists public.user_location_shares (
  user_id uuid primary key references auth.users(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy_m double precision check (accuracy_m is null or accuracy_m >= 0),
  captured_at timestamptz not null default now()
);

alter table public.user_location_shares enable row level security;

revoke all on table public.user_location_shares from anon, public;
grant select, insert, update, delete on table public.user_location_shares to authenticated;

drop policy if exists "Users can read their own shared location" on public.user_location_shares;
create policy "Users can read their own shared location"
  on public.user_location_shares for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own shared location" on public.user_location_shares;
create policy "Users can create their own shared location"
  on public.user_location_shares for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own shared location" on public.user_location_shares;
create policy "Users can update their own shared location"
  on public.user_location_shares for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own shared location" on public.user_location_shares;
create policy "Users can delete their own shared location"
  on public.user_location_shares for delete to authenticated
  using ((select auth.uid()) = user_id);
