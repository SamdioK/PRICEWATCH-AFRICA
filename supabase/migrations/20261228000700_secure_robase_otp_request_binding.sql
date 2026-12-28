create table if not exists private.business_phone_otp_requests (
  otp_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  phone_e164 text not null,
  country_id uuid not null references public.countries(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists business_phone_otp_requests_user_idx
  on private.business_phone_otp_requests(user_id, created_at desc);
alter table private.business_phone_otp_requests enable row level security;
revoke all on private.business_phone_otp_requests from public, anon, authenticated;
grant all on private.business_phone_otp_requests to service_role;