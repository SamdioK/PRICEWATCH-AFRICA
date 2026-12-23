insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('price-report-evidence', 'price-report-evidence', false, 8388608, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='price_evidence_insert_own') then
    create policy price_evidence_insert_own on storage.objects
      for insert to authenticated
      with check (bucket_id='price-report-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='price_evidence_read_own') then
    create policy price_evidence_read_own on storage.objects
      for select to authenticated
      using (bucket_id='price-report-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='price_evidence_delete_own') then
    create policy price_evidence_delete_own on storage.objects
      for delete to authenticated
      using (bucket_id='price-report-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
  end if;
end $$;
