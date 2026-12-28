-- Seller-owned product confirmation and private photo evidence.
create table if not exists public.seller_product_confirmations (
 id uuid primary key default gen_random_uuid(),
 provider_id uuid not null references public.service_provider_profiles(id) on delete cascade,
 seller_user_id uuid not null references auth.users(id) on delete cascade,
 product_variant_id uuid not null references public.product_variants(id) on delete restrict,
 seller_photo_path text not null,
 seller_confirmed_brand text,
 seller_confirmed_pack text,
 seller_attestation text not null,
 status text not null default 'pending' check(status in ('pending','verified','rejected','withdrawn')),
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,
 review_note text,
 created_at timestamptz not null default now(),
 check(length(trim(seller_product_confirmations.seller_photo_path))>0),
 check(length(trim(seller_product_confirmations.seller_attestation))>12)
);
create index if not exists seller_product_confirmations_owner_idx on public.seller_product_confirmations(seller_user_id,created_at desc);
create index if not exists seller_product_confirmations_variant_idx on public.seller_product_confirmations(product_variant_id,status);
alter table public.seller_product_confirmations enable row level security;
drop policy if exists seller_product_confirmations_owner_read on public.seller_product_confirmations;
create policy seller_product_confirmations_owner_read on public.seller_product_confirmations for select to authenticated using(seller_user_id=auth.uid());
drop policy if exists seller_product_confirmations_owner_insert on public.seller_product_confirmations;
create policy seller_product_confirmations_owner_insert on public.seller_product_confirmations for insert to authenticated with check(
 seller_user_id=auth.uid() and status='pending' and reviewed_by is null and reviewed_at is null and review_note is null
 and exists(select 1 from public.service_provider_profiles p where p.id=provider_id and p.user_id=auth.uid())
);
drop policy if exists seller_product_confirmations_catalogue_admin_read on public.seller_product_confirmations;
create policy seller_product_confirmations_catalogue_admin_read on public.seller_product_confirmations for select to authenticated using(
 exists(select 1 from public.user_role_assignments ura where ura.user_id=auth.uid() and ura.role in ('catalogue_admin','admin','platform_admin') and (ura.expires_at is null or ura.expires_at>now()))
);
create or replace function public.guard_seller_product_confirmation_review()
returns trigger language plpgsql set search_path=public as $$
begin
 if auth.uid() is not null and (new.status is distinct from old.status or new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at or new.review_note is distinct from old.review_note) then
  raise exception 'Seller product confirmation review is managed by PRICEWATCH AFRICA';
 end if;
 return new;
end; $$;
drop trigger if exists seller_product_confirmation_review_guard on public.seller_product_confirmations;
create trigger seller_product_confirmation_review_guard before update on public.seller_product_confirmations for each row execute function public.guard_seller_product_confirmation_review();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('seller-product-evidence','seller-product-evidence',false,8388608,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=8388608,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists seller_product_evidence_owner_upload on storage.objects;
create policy seller_product_evidence_owner_upload on storage.objects for insert to authenticated with check(bucket_id='seller-product-evidence' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists seller_product_evidence_owner_read on storage.objects;
create policy seller_product_evidence_owner_read on storage.objects for select to authenticated using(
 bucket_id='seller-product-evidence' and ((storage.foldername(name))[1]=auth.uid()::text or exists(
 select 1 from public.user_role_assignments ura where ura.user_id=auth.uid() and ura.role in ('catalogue_admin','admin','platform_admin') and (ura.expires_at is null or ura.expires_at>now())
 ))
);
