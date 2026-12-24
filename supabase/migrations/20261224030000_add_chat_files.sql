-- 팀 채팅 파일 첨부. 파일은 비공개 보관함에 두고 팀원만 읽는다. (운영 DB에 적용됨)
alter table public.workplace_messages
  add column file_path text unique,
  add column file_name text check (char_length(file_name) between 1 and 255),
  add column file_size integer check (file_size between 1 and 10485760),
  add constraint workplace_messages_file_check check (
    (file_path is null and file_name is null and file_size is null)
    or (file_path is not null and file_name is not null and file_size is not null
        and starts_with(file_path, member_id || '/'))
  );

-- 파일을 보낼 때는 글이 없어도 된다.
alter table public.workplace_messages drop constraint workplace_messages_content_check;
alter table public.workplace_messages add constraint workplace_messages_content_check
  check (char_length(content) <= 500 and (char_length(content) >= 1 or file_path is not null));

grant insert (file_path, file_name, file_size) on public.workplace_messages to authenticated;

insert into storage.buckets (id, name, public, file_size_limit)
values ('workplace-chat-files', 'workplace-chat-files', false, 10485760);

create policy "members can read chat files" on storage.objects
  for select to authenticated
  using (bucket_id = 'workplace-chat-files' and (select private.is_workplace_member()));

-- 본인 member_id 폴더에만 올릴 수 있다.
create policy "members can upload own chat files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'workplace-chat-files'
    and (storage.foldername(name))[1] = (
      select member_id from public.workplace_members
      where email = lower((select auth.jwt()) ->> 'email')
    )
  );
