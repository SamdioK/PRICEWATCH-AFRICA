alter table public.user_profiles add column if not exists preferred_local_government_id uuid references public.local_governments(id) on delete set null;
create index if not exists user_profiles_preferred_state_idx on public.user_profiles(preferred_state_id);
create index if not exists user_profiles_preferred_lga_idx on public.user_profiles(preferred_local_government_id);