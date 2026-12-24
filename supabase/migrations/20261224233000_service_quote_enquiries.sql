-- Quote enquiries are separate from fixed-price orders so a quote request is never recorded as a zero-value purchase.
create table if not exists public.service_enquiries (
  id uuid primary key default gen_random_uuid(),
  enquiry_number text not null unique default ('PWA-Q-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  customer_user_id uuid not null references auth.users(id) on delete cascade,
  provider_id uuid not null references public.service_provider_profiles(id),
  listing_id uuid not null references public.service_listings(id),
  status text not null default 'submitted' check(status in ('submitted','viewed','quoted','accepted','declined','closed')),
  delivery_state_id uuid not null references public.states(id),
  delivery_local_government_id uuid not null references public.local_governments(id),
  delivery_address text not null,
  recipient_name text not null,
  recipient_phone text not null,
  customer_notes text,
  provider_quote numeric(14,2),
  quote_currency char(3) not null default 'NGN',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check(provider_quote is null or provider_quote >= 0)
);
alter table public.service_enquiries enable row level security;
drop policy if exists service_enquiries_customer_read on public.service_enquiries;
create policy service_enquiries_customer_read on public.service_enquiries
  for select to authenticated using(customer_user_id=auth.uid());
drop policy if exists service_enquiries_provider_read on public.service_enquiries;
create policy service_enquiries_provider_read on public.service_enquiries
  for select to authenticated using(exists(
    select 1 from public.service_provider_profiles p where p.id=provider_id and p.user_id=auth.uid()
  ));

create or replace function public.request_service_quote(
 p_listing_id uuid,p_delivery_state_id uuid,p_delivery_local_government_id uuid,
 p_delivery_address text,p_recipient_name text,p_recipient_phone text,p_customer_notes text default null
) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 v_user uuid:=auth.uid(); v_listing public.service_listings%rowtype;
 v_provider public.service_provider_profiles%rowtype; v_id uuid; v_number text;
begin
 if v_user is null then raise exception 'Sign in to request a quote'; end if;
 if coalesce(length(trim(p_delivery_address)),0)<8 or coalesce(length(trim(p_recipient_name)),0)<2
   or coalesce(length(trim(p_recipient_phone)),0)<7 then
   raise exception 'Complete the recipient and delivery details';
 end if;
 if not exists(select 1 from public.local_governments l where l.id=p_delivery_local_government_id
   and l.state_id=p_delivery_state_id and l.is_active) then
   raise exception 'Choose a valid delivery location';
 end if;
 select l.* into v_listing from public.service_listings l
 where l.id=p_listing_id and l.is_active and l.price_type in ('quote','starting_from')
 and l.availability_status in ('available','limited') for share;
 if not found then raise exception 'This listing is not currently accepting quote requests'; end if;
 select * into v_provider from public.service_provider_profiles
 where id=v_listing.provider_id and is_active and verification_status='verified';
 if not found then raise exception 'This provider is not currently available'; end if;
 insert into public.service_enquiries(customer_user_id,provider_id,listing_id,delivery_state_id,
   delivery_local_government_id,delivery_address,recipient_name,recipient_phone,customer_notes)
 values(v_user,v_provider.id,v_listing.id,p_delivery_state_id,p_delivery_local_government_id,
   trim(p_delivery_address),trim(p_recipient_name),trim(p_recipient_phone),
   nullif(trim(coalesce(p_customer_notes,'')))
 ) returning id,enquiry_number into v_id,v_number;
 return jsonb_build_object('id',v_id,'enquiry_number',v_number);
end $$;
revoke all on function public.request_service_quote(uuid,uuid,uuid,text,text,text,text) from public,anon;
grant execute on function public.request_service_quote(uuid,uuid,uuid,text,text,text,text) to authenticated;
comment on table public.service_enquiries is 'Customer enquiries for provider services whose price or scope requires a quote.';
