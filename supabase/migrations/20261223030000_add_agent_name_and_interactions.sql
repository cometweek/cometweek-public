-- 에이전트 이름, 자유 위치, 손님 의자, 감정 이모지, 상호작용. 기존 값은 지우거나 바꾸지 않는다. (운영 DB에 적용됨)
alter table public.workplace_members
  add column agent_name text check (char_length(agent_name) between 1 and 8),
  add column position_x integer check (position_x between 0 and 1460),
  add column position_y integer check (position_y between 0 and 914),
  add column emote text check (emote in ('happy', 'laugh', 'surprise', 'sad', 'angry', 'love')),
  add column emote_at timestamptz,
  add column interaction text check (interaction in ('talk', 'tussle')),
  add column interaction_with text references public.workplace_members (member_id),
  add column interaction_at timestamptz;

grant update (agent_name, position_x, position_y, emote, emote_at, interaction, interaction_with, interaction_at)
  on public.workplace_members to authenticated;

-- free: 마우스로 옮긴 자리, guest_N: N번 방 보조 의자, host_N: 주인이 비운 N번 방 의자
alter table public.workplace_members drop constraint workplace_members_location_check;
alter table public.workplace_members add constraint workplace_members_location_check
  check (location in (
    'office', 'meeting', 'sofa_1', 'sofa_2', 'sofa_3', 'sofa_4', 'coffee', 'water', 'snack',
    'free', 'guest_1', 'guest_2', 'guest_3', 'guest_4', 'host_1', 'host_2', 'host_3', 'host_4'
  ));
alter table public.workplace_members add constraint workplace_members_free_position_check
  check (location <> 'free' or (position_x is not null and position_y is not null));
