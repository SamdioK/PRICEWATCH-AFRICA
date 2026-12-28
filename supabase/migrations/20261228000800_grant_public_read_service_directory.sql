-- Allow the public service directory to read its category and published listing records.
-- Row-level security remains the source of row visibility; this migration only grants SELECT.
grant select on table public.service_categories to anon, authenticated;
grant select on table public.service_listings to anon, authenticated;
grant select on table public.service_provider_profiles to anon, authenticated;
notify pgrst, 'reload schema';
