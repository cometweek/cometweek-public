-- 고를 수 있는 캐릭터 여덟 종 추가. 이미 고른 캐릭터는 그대로다. (운영 DB에 적용됨)
alter table public.workplace_members drop constraint workplace_members_character_check;
alter table public.workplace_members add constraint workplace_members_character_check
  check (character in (
    'dog', 'hamster', 'koala', 'duck', 'otter', 'hedgehog', 'sheep', 'red_panda', 'pig', 'tiger',
    'bear', 'squirrel', 'rabbit', 'cat', 'fox', 'penguin', 'owl', 'deer'
  ));
