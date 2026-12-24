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