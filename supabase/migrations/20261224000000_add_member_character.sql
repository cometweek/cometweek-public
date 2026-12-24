-- 팀원이 직접 고르는 캐릭터(가장 최근에 고른 값이 남는다). 처음 값은 지금까지 쓰던 캐릭터다. (운영 DB에 적용됨)
alter table public.workplace_members add column character text;
update public.workplace_members set character = case member_id
  when 'member_01' then 'hamster'
  when 'member_02' then 'koala'
  when 'member_03' then 'duck'
  else 'dog'
end;
alter table public.workplace_members alter column character set not null;
alter table public.workplace_members add constraint workplace_members_character_check
  check (character in ('dog', 'hamster', 'koala', 'duck', 'otter', 'hedgehog', 'sheep', 'red_panda', 'pig', 'tiger'));
grant update (character) on public.workplace_members to authenticated;
