-- Orders must be created through the transactional checkout RPC only.
-- This prevents clients from inserting incomplete order headers without line items or delivery jobs.
drop policy if exists service_orders_buyer_insert on public.service_orders;
comment on function public.place_service_order(uuid,numeric,uuid,uuid,uuid,text,text,text,text)
is 'Atomically creates a customer service order, its item snapshot and an awaiting-assignment delivery job after validating the approved provider listing.';
