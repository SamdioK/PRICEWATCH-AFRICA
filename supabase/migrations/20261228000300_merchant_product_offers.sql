alter table public.service_provider_profiles
  add column if not exists merchant_profile_id uuid references public.merchant_profiles(id) on delete set null;

create unique index if not exists merchant_profiles_owner_user_id_uidx
  on public.merchant_profiles(owner_user_id);

create or replace function public.sync_service_provider_merchant_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_merchant_id uuid;
begin
  if new.provider_type <> 'shop' then
    return new;
  end if;

  insert into public.merchant_profiles (
    owner_user_id, business_name, contact_phone, address,
    verification_status, is_active
  ) values (
    new.user_id, new.business_name, new.phone_e164, new.street_address,
    case when new.verification_status in ('pending','verified','rejected','suspended')
      then new.verification_status else 'unverified' end,
    (new.verification_status = 'verified' and new.is_active = true)
  )
  on conflict (owner_user_id) do update set
    business_name = excluded.business_name,
    contact_phone = excluded.contact_phone,
    address = excluded.address,
    verification_status = excluded.verification_status,
    is_active = excluded.is_active,
    updated_at = now()
  returning id into v_merchant_id;

  new.merchant_profile_id := v_merchant_id;
  return new;
end;
$$;

drop trigger if exists sync_service_provider_merchant_profile on public.service_provider_profiles;
create trigger sync_service_provider_merchant_profile
before insert or update of user_id, business_name, phone_e164, street_address,
  provider_type, verification_status, is_active
on public.service_provider_profiles
for each row execute function public.sync_service_provider_merchant_profile();

create or replace function public.submit_merchant_offer(
  p_product_variant_id uuid,
  p_price_amount numeric,
  p_availability_status text default 'available'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_provider public.service_provider_profiles%rowtype;
  v_listing_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sign in is required.';
  end if;
  if p_price_amount is null or p_price_amount <= 0 then
    raise exception 'Enter a price greater than zero.';
  end if;
  if p_availability_status not in ('available','limited','out_of_stock') then
    raise exception 'Invalid availability status.';
  end if;

  select * into v_provider
  from public.service_provider_profiles
  where user_id = v_user_id and provider_type = 'shop'
  limit 1;

  if not found or v_provider.merchant_profile_id is null then
    raise exception 'Register your shop before submitting an offer.';
  end if;
  if v_provider.verification_status <> 'verified' or v_provider.is_active is not true then
    raise exception 'Your shop must be verified and active before submitting price offers.';
  end if;

  if not exists (
    select 1 from public.seller_product_confirmations c
    where c.provider_id = v_provider.id
      and c.product_variant_id = p_product_variant_id
      and c.status = 'verified'
  ) then
    raise exception 'This exact product variant must first be confirmed and verified by PRICEWATCH.';
  end if;

  insert into public.merchant_listings (
    merchant_id, product_variant_id, price_amount, currency_code,
    availability_status, listing_status
  ) values (
    v_provider.merchant_profile_id, p_product_variant_id, p_price_amount,
    'NGN', p_availability_status, 'pending'
  ) returning id into v_listing_id;

  return v_listing_id;
end;
$$;

create or replace function public.review_merchant_offer(
  p_listing_id uuid,
  p_decision text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in is required.';
  end if;
  if p_decision not in ('published','rejected') then
    raise exception 'Decision must be published or rejected.';
  end if;
  if not exists (
    select 1 from public.user_role_assignments ura
    where ura.user_id = auth.uid()
      and ura.role in ('catalogue_admin','admin','platform_admin')
      and (ura.expires_at is null or ura.expires_at > now())
  ) then
    raise exception 'You are not authorised to review merchant offers.';
  end if;

  update public.merchant_listings
  set listing_status = p_decision, updated_at = now()
  where id = p_listing_id and listing_status = 'pending';

  if not found then
    raise exception 'Pending merchant offer not found.';
  end if;
end;
$$;

revoke all on function public.submit_merchant_offer(uuid,numeric,text) from public, anon;
grant execute on function public.submit_merchant_offer(uuid,numeric,text) to authenticated;
revoke all on function public.review_merchant_offer(uuid,text) from public, anon;
grant execute on function public.review_merchant_offer(uuid,text) to authenticated;

drop policy if exists merchant_owner_read_listings on public.merchant_listings;
create policy merchant_owner_read_listings on public.merchant_listings
for select to authenticated
using (exists (
  select 1 from public.merchant_profiles mp
  where mp.id = merchant_listings.merchant_id and mp.owner_user_id = auth.uid()
));

drop policy if exists merchant_admin_read_listings on public.merchant_listings;
create policy merchant_admin_read_listings on public.merchant_listings
for select to authenticated
using (exists (
  select 1 from public.user_role_assignments ura
  where ura.user_id = auth.uid()
    and ura.role in ('catalogue_admin','admin','platform_admin')
    and (ura.expires_at is null or ura.expires_at > now())
));
