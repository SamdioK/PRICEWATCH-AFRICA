alter table public.service_provider_profiles
  add column if not exists country_id uuid references public.countries(id);
create index if not exists service_provider_profiles_country_id_idx
  on public.service_provider_profiles(country_id);
