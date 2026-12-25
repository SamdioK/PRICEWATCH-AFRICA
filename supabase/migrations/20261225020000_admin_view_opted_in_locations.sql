-- Allow active PRICEWATCH administrators to view locations only while a member has opted in.
-- Members retain the ability to read and manage only their own location row.
drop policy if exists "Authorised admins can view opted-in locations" on public.user_location_shares;
create policy "Authorised admins can view opted-in locations"
on public.user_location_shares
for select
to authenticated
using (
  exists (
    select 1
    from public.user_role_assignments ura
    where ura.user_id = (select auth.uid())
      and ura.role::text in ('admin', 'platform_admin')
      and (ura.expires_at is null or ura.expires_at > now())
  )
);
