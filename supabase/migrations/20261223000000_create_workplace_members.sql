-- 작업장에 들어올 수 있는 팀원과 접속·자리 상태. (운영 DB에 적용됨. 팀원 이메일은 개인정보라 여기에 적지 않는다.)
create schema if not exists private;

create table public.workplace_members (
  member_id text primary key,
  email text not null unique check (email = lower(email)),
  location text not null default 'office' check (location in ('office', 'meeting')),
  is_away boolean not null default false,
  last_seen_at timestamptz
);
comment on table public.workplace_members is '작업장에 들어올 수 있는 팀원과 접속·자리 상태';

-- 정책 안에서 같은 표를 다시 읽으면 무한 재귀가 되므로 함수로 분리한다.
create function private.is_workplace_member() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.workplace_members
    where email = lower((select auth.jwt()) ->> 'email')
  );
$$;
revoke all on function private.is_workplace_member() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_workplace_member() to authenticated;

alter table public.workplace_members enable row level security;
revoke all on public.workplace_members from anon, authenticated;
grant select on public.workplace_members to authenticated;
grant update (location, is_away, last_seen_at) on public.workplace_members to authenticated;

create policy "members can read workplace" on public.workplace_members
  for select to authenticated
  using ((select private.is_workplace_member()));

create policy "members can update own state" on public.workplace_members
  for update to authenticated
  using (email = lower((select auth.jwt()) ->> 'email'))
  with check (email = lower((select auth.jwt()) ->> 'email'));
