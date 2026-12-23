-- 팀원이 직접 고르는 역할(가장 최근에 고른 값이 남는다)과 탕비실 정수기 자리. (운영 DB에 적용됨)
alter table public.workplace_members add column role text;
update public.workplace_members set role = case member_id
  when 'member_01' then 'DEV'
  when 'member_02' then 'DBA'
  when 'member_03' then 'AA'
  else 'FE'
end;
alter table public.workplace_members alter column role set not null;
alter table public.workplace_members add constraint workplace_members_role_check
  check (role in ('DEV', 'DBA', 'AA', 'FE'));
grant update (role) on public.workplace_members to authenticated;

alter table public.workplace_members drop constraint workplace_members_location_check;
alter table public.workplace_members add constraint workplace_members_location_check
  check (location in ('office', 'meeting', 'sofa_1', 'sofa_2', 'sofa_3', 'sofa_4', 'coffee', 'water', 'snack'));
