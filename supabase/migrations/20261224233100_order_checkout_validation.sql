-- Fixed-price checkout creates the order header, item snapshot and delivery job atomically.
-- Quote-based services use request_service_quote and must not create zero-value purchase orders.
alter table public.service_orders add column if not exists delivery_fee_status text not null default 'quote_pending'
  check(delivery_fee_status in ('quote_pending','quoted','accepted','waived'));

drop function if exists public.place_service_order(uuid,numeric,uuid,uuid,uuid,text,text,text,text);
create function public.place_service_order(
  p_listing_id uuid,p_quantity numeric,p_delivery_state_id uuid,p_delivery_local_government_id uuid,
  p_delivery_settlement_id uuid,p_delivery_address text,p_recipient_name text,p_recipient_phone text,
  p_customer_notes text default null
) returns table(order_id uuid,order_number text)
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 v_user_id uuid:=auth.uid(); v_listing public.service_listings%rowtype;
 v_order_id uuid; v_order_number text; v_subtotal numeric(14,2);
begin
 if v_user_id is null then raise exception 'Sign in to place an order'; end if;
 if p_quantity is null or p_quantity<=0 or p_quantity>10000 then raise exception 'Enter a valid quantity'; end if;
 if coalesce(length(trim(p_delivery_address)),0)<8 then raise exception 'Enter a complete delivery address'; end if;
 if coalesce(length(trim(p_recipient_name)),0)<2 then raise exception 'Enter the recipient name'; end if;
 if coalesce(length(trim(p_recipient_phone)),0)<7 then raise exception 'Enter a valid contact phone number'; end if;
 if p_delivery_state_id is null or p_delivery_local_government_id is null then
   raise exception 'Choose your delivery state and local government';
 end if;
 if not exists(select 1 from public.local_governments l where l.id=p_delivery_local_government_id
   and l.state_id=p_delivery_state_id and l.is_active) then
   raise exception 'The selected local government does not belong to the selected state';
 end if;
 if p_delivery_settlement_id is not null and not exists(
   select 1 from public.settlements s join public.local_governments l on l.id=s.local_government_id
   where s.id=p_delivery_settlement_id and l.id=p_delivery_local_government_id and s.is_active
 ) then raise exception 'The selected settlement does not belong to the selected local government'; end if;
 select l.* into v_listing from public.service_listings l
 join public.service_provider_profiles p on p.id=l.provider_id
 where l.id=p_listing_id and l.is_active and l.availability_status in ('available','limited')
   and p.is_active and p.verification_status='verified'
 for share of l;
 if not found then raise exception 'This listing is not currently available'; end if;
 if v_listing.price_type<>'fixed' or v_listing.price_amount is null then
   raise exception 'This listing requires a quote. Submit a service enquiry instead';
 end if;
 v_subtotal:=round(v_listing.price_amount*p_quantity,2);
 insert into public.service_orders(buyer_user_id,provider_id,status,payment_status,subtotal,delivery_fee,
   total_amount,delivery_fee_status,delivery_address,recipient_name,recipient_phone,customer_notes,
   delivery_state_id,delivery_local_government_id,delivery_settlement_id)
 values(v_user_id,v_listing.provider_id,'placed','pending',v_subtotal,0,v_subtotal,'quote_pending',
   trim(p_delivery_address),trim(p_recipient_name),trim(p_recipient_phone),
   nullif(trim(coalesce(p_customer_notes,'')),''),p_delivery_state_id,p_delivery_local_government_id,
   p_delivery_settlement_id)
 returning id,service_orders.order_number into v_order_id,v_order_number;
 insert into public.service_order_items(order_id,listing_id,item_title_snapshot,quantity,unit_price,line_total)
 values(v_order_id,v_listing.id,v_listing.title,p_quantity,v_listing.price_amount,v_subtotal);
 insert into public.delivery_jobs(order_id,status) values(v_order_id,'awaiting_assignment');
 return query select v_order_id,v_order_number;
end $$;
revoke all on function public.place_service_order(uuid,numeric,uuid,uuid,uuid,text,text,text,text) from public,anon;
grant execute on function public.place_service_order(uuid,numeric,uuid,uuid,uuid,text,text,text,text) to authenticated;
comment on function public.place_service_order(uuid,numeric,uuid,uuid,uuid,text,text,text,text)
is 'Atomically creates a fixed-price customer order, item snapshot and awaiting-assignment delivery job after validating the approved provider listing and delivery location.';
