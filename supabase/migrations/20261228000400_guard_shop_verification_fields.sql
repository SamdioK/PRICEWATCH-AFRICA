create or replace function public.guard_service_provider_review_fields()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is not null and not exists (
    select 1 from public.user_role_assignments ura
    where ura.user_id=auth.uid()
      and ura.role in ('catalogue_admin','admin','platform_admin')
      and (ura.expires_at is null or ura.expires_at>now())
  ) then
    if tg_op='INSERT' then
      if new.verification_status <> 'unverified' or new.is_active is distinct from false then
        raise exception 'New shop profiles must enter the verification queue.';
      end if;
    elsif old.verification_status is distinct from new.verification_status
       or old.is_active is distinct from new.is_active then
      raise exception 'Only authorised administrators can change shop verification status.';
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists a_guard_service_provider_review_fields on public.service_provider_profiles;
create trigger a_guard_service_provider_review_fields
before insert or update of verification_status,is_active
on public.service_provider_profiles
for each row execute function public.guard_service_provider_review_fields();
