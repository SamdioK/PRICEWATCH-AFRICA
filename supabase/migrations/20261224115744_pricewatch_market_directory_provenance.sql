alter table public.markets
  add column if not exists directory_source text,
  add column if not exists directory_source_url text,
  add column if not exists directory_reviewed_at timestamptz;
