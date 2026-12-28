create schema if not exists private;

create table if not exists private.business_phone_verifications (
  user_id uuid not null references auth.users(id) on delete cascade,
  phone_e164 text not null,
  country_id uuid not null references public.countries(id),
  verified_at timestamptz not null default now(),
  expires_at timestamptz not null,
  primary key (user_id, phone_e164)
);

alter table private.business_phone_verifications enable row level security;
revoke all on private.business_phone_verifications from public, anon, authenticated;
grant all on private.business_phone_verifications to service_role;

create or replace function public.require_verified_business_phone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and new.phone_e164 is not distinct from old.phone_e164
     and new.country_id is not distinct from old.country_id then
    return new;
  end if;

  if new.phone_e164 is null or new.country_id is null then
    raise exception 'A verified business phone number and country are required.';
  end if;

  if not exists (
    select 1
    from private.business_phone_verifications v
    where v.user_id = new.user_id
      and v.phone_e164 = new.phone_e164
      and v.country_id = new.country_id
      and v.expires_at > now()
  ) then
    raise exception 'Verify this business phone number by SMS before saving it.';
  end if;

  delete from private.business_phone_verifications v
  where v.user_id = new.user_id
    and v.phone_e164 = new.phone_e164
    and v.country_id = new.country_id;

  return new;
end;
$$;

revoke all on function public.require_verified_business_phone() from public, anon, authenticated;

drop trigger if exists require_verified_business_phone on public.service_provider_profiles;
create trigger require_verified_business_phone
before insert or update of phone_e164, country_id
on public.service_provider_profiles
for each row execute function public.require_verified_business_phone();

create or replace function public.record_business_phone_verification(
  p_user_id uuid,
  p_phone_e164 text,
  p_country_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null
     or p_phone_e164 !~ '^\\+[1-9][0-9]{7,14}$'
     or p_country_id is null then
    raise exception 'Invalid phone verification record.';
  end if;

  insert into private.business_phone_verifications(user_id,phone_e164,country_id,verified_at,expires_at)
  values(p_user_id,p_phone_e164,p_country_id,now(),now()+interval '30 minutes')
  on conflict(user_id,phone_e164) do update set
    country_id=excluded.country_id,
    verified_at=excluded.verified_at,
    expires_at=excluded.expires_at;
end;
$$;

revoke all on function public.record_business_phone_verification(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.record_business_phone_verification(uuid,text,uuid) to service_role;
