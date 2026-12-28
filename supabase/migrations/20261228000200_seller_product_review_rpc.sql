-- Privileged seller product review RPC.
create or replace function public.review_seller_product_confirmation(p_confirmation_id uuid,p_decision text,p_review_note text default null)
returns public.seller_product_confirmations language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_result public.seller_product_confirmations;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if p_decision not in ('verified','rejected') then raise exception 'Decision must be verified or rejected'; end if;
 if not exists(select 1 from public.user_role_assignments ura where ura.user_id=v_user and ura.role in ('catalogue_admin','admin','platform_admin') and (ura.expires_at is null or ura.expires_at>now())) then raise exception 'Not authorised to review seller products'; end if;
 if p_decision='rejected' and nullif(trim(p_review_note),'') is null then raise exception 'A review note is required when rejecting a submission'; end if;
 update public.seller_product_confirmations set status=p_decision,reviewed_by=v_user,reviewed_at=now(),review_note=nullif(trim(p_review_note),'')
 where id=p_confirmation_id and status='pending' returning * into v_result;
 if not found then raise exception 'Pending seller product confirmation was not found'; end if;
 return v_result;
end; $$;
revoke all on function public.review_seller_product_confirmation(uuid,text,text) from public,anon;
grant execute on function public.review_seller_product_confirmation(uuid,text,text) to authenticated;
create or replace function public.guard_seller_product_confirmation_review()
returns trigger language plpgsql set search_path=public as $$
begin
 if current_user='authenticated' and (new.status is distinct from old.status or new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at or new.review_note is distinct from old.review_note) then raise exception 'Seller product confirmation review is managed by PRICEWATCH AFRICA'; end if;
 return new;
end; $$;
drop policy if exists provider_admin_read on public.service_provider_profiles;
create policy provider_admin_read on public.service_provider_profiles for select to authenticated using (
 exists(select 1 from public.user_role_assignments ura where ura.user_id=auth.uid()
 and ura.role in ('catalogue_admin','admin','platform_admin')
 and (ura.expires_at is null or ura.expires_at>now()))
);
