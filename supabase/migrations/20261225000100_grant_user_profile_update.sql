-- Allow signed-in users to update only the profile fields used by Edit Profile.
-- Existing RLS policies continue to restrict updates to the user's own row.
grant update (display_name, phone_e164, updated_at)
on table public.user_profiles
to authenticated;
