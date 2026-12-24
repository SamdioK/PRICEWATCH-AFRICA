create or replace function public.guard_service_provider_verification_fields()
returns trigger language plpgsql set search_path=public as $$
begin
 if auth.uid() is not null then
  if tg_op='INSERT' then new.verification_status:='unverified'; new.is_active:=false;
  elsif new.verification_status is distinct from old.verification_status or new.is_active is distinct from old.is_active then raise exception 'Provider verification is managed by PRICEWATCH AFRICA';
  end if;
 end if;
 return new;
end; $$;
drop trigger if exists service_provider_verification_guard on public.service_provider_profiles;
create trigger service_provider_verification_guard before insert or update on public.service_provider_profiles for each row execute function public.guard_service_provider_verification_fields();
create or replace function public.guard_service_listing_publication()
returns trigger language plpgsql set search_path=public as $$
begin
 if auth.uid() is not null then
  if tg_op='INSERT' then new.is_active:=false;
  elsif new.is_active is distinct from old.is_active then raise exception 'Listing publication is managed by PRICEWATCH AFRICA';
  end if;
 end if;
 return new;
end; $$;
drop trigger if exists service_listing_publication_guard on public.service_listings;
create trigger service_listing_publication_guard before insert or update on public.service_listings for each row execute function public.guard_service_listing_publication();
-- Recreate the checkout RPC with delivery-location integrity validation.
create or replace function public.place_service_order(
 p_listing_id uuid,p_quantity numeric,p_delivery_state_id uuid,p_delivery_local_government_id uuid,
 p_delivery_settlement_id uuid,p_delivery_address text,p_recipient_name text,p_recipient_phone text,
 p_customer_notes text default null
)
returns table(order_id uuid,order_number text)
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 v_user uuid:=auth.uid(); v_listing public.service_listings%rowtype; v_order_id uuid;
 v_order_number text; v_subtotal numeric(14,2); v_state_id uuid;
begin
 if v_user is null then raise exception 'Sign in to place an order'; end if;
 if p_quantity is null or p_quantity<=0 or p_quantity>999 then raise exception 'Enter a valid quantity'; end if;
 if nullif(trim(p_delivery_address),'') is null or nullif(trim(p_recipient_name),'') is null or nullif(trim(p_recipient_phone),'') is null then
  raise exception 'Delivery address and recipient details are required';
 end if;
 select l.* into v_listing from public.service_listings l
 join public.service_provider_profiles p on p.id=l.provider_id
 where l.id=p_listing_id and l.is_active and l.availability_status in ('available','limited')
 and p.is_active and p.verification_status='verified';
 if not found then raise exception 'This shop item or service is not currently available'; end if;
 if v_listing.price_type<>'quote' and v_listing.price_amount is null then raise exception 'The provider has not published a price for this listing'; end if;
 v_state_id:=coalesce(p_delivery_state_id,(select state_id from public.service_provider_profiles where id=v_listing.provider_id));
 if p_delivery_local_government_id is not null and not exists(
  select 1 from public.local_governments where id=p_delivery_local_government_id and state_id=v_state_id
 ) then raise exception 'The selected local government does not belong to the selected state'; end if;
 v_subtotal:=case when v_listing.price_amount is null then 0 else round(v_listing.price_amount*p_quantity,2) end;
 insert into public.service_orders(buyer_user_id,provider_id,currency_code,subtotal,delivery_fee,total_amount,
  delivery_state_id,delivery_local_government_id,delivery_settlement_id,delivery_address,recipient_name,recipient_phone,customer_notes)
 values(v_user,v_listing.provider_id,v_listing.currency_code,v_subtotal,0,v_subtotal,v_state_id,
  p_delivery_local_government_id,p_delivery_settlement_id,trim(p_delivery_address),trim(p_recipient_name),
  trim(p_recipient_phone),nullif(trim(p_customer_notes),'')) returning id,service_orders.order_number into v_order_id,v_order_number;
 insert into public.service_order_items(order_id,listing_id,item_title_snapshot,quantity,unit_price,line_total)
 values(v_order_id,v_listing.id,v_listing.title,p_quantity,coalesce(v_listing.price_amount,0),v_subtotal);
 insert into public.delivery_jobs(order_id,status) values(v_order_id,'awaiting_assignment');
 return query select v_order_id,v_order_number;
end; $$;
revoke all on function public.place_service_order(uuid,numeric,uuid,uuid,uuid,text,text,text,text) from public,anon;
grant execute on function public.place_service_order(uuid,numeric,uuid,uuid,uuid,text,text,text,text) to authenticated;
