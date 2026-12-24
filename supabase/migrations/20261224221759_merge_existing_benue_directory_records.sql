-- Keep the original Benue state row because existing Benue markets and settlements reference its LGAs.
-- Remove the second Benue copy introduced by the national reference import, then normalise the original row.
with duplicate_benue as (
  select id from public.states where lower(name)='benue' and code='NG007'
)
delete from public.local_governments where state_id in (select id from duplicate_benue);
delete from public.states where lower(name)='benue' and code='NG007';
update public.states set code='NG007',slug='benue-ng007',is_pilot=true
where lower(name)='benue' and code='BEN';