-- 공용 로비 자리(소파 네 칸, 커피머신, 다과)와 팀 채팅. (운영 DB에 적용됨)
alter table public.workplace_members drop constraint workplace_members_location_check;
alter table public.workplace_members add constraint workplace_members_location_check
  check (location in ('office', 'meeting', 'sofa_1', 'sofa_2', 'sofa_3', 'sofa_4', 'coffee', 'snack'));

create table public.workplace_messages (
  message_id bigint generated always as identity primary key,
  member_id text not null references public.workplace_members (member_id),
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now()
);
comment on table public.workplace_messages is '작업장 팀 채팅';
create index workplace_messages_member_id_idx on public.workplace_messages (member_id);

alter table public.workplace_messages enable row level security;
revoke all on public.workplace_messages from anon, authenticated;
grant select on public.workplace_messages to authenticated;
grant insert (member_id, content) on public.workplace_messages to authenticated;

create policy "members can read messages" on public.workplace_messages
  for select to authenticated
  using ((select private.is_workplace_member()));

create policy "members can send own messages" on public.workplace_messages
  for insert to authenticated
  with check (
    member_id = (
      select member_id from public.workplace_members
      where email = lower((select auth.jwt()) ->> 'email')
    )
  );
