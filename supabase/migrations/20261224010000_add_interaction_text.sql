-- 말 걸기 말풍선에 적은 글. 말을 거는 동안에만 있다. (운영 DB에 적용됨)
alter table public.workplace_members
  add column interaction_text text check (char_length(interaction_text) between 1 and 30);
grant update (interaction_text) on public.workplace_members to authenticated;
