import os

import httpx
from postgrest.exceptions import APIError
from supabase import Client, ClientOptions, StorageException, create_client

CHAT_FILE_BUCKET = "workplace-chat-files"


class WorkplaceConfigError(Exception):
    """필수 환경변수가 없을 때."""


class WorkplaceStorageError(Exception):
    """Supabase에서 작업장 상태를 읽거나 쓰지 못했을 때."""


class WorkplaceRepository:

    def __init__(self):
        self.supabase_url = os.environ.get("SUPABASE_URL", "").strip()
        self.supabase_key = os.environ.get("SUPABASE_KEY", "").strip()

    def find_all(self, access_token: str) -> list[dict]:
        """로그인한 사람의 권한(RLS)으로 읽는다. 팀원이 아니면 빈 목록이 온다."""
        client = self._create_client(access_token)
        try:
            response = (
                client.table("workplace_members")
                .select(
                    "member_id, email, agent_name, character, role, location, position_x, position_y, is_away, "
                    "last_seen_at, emote, emote_at, interaction, interaction_with, interaction_text"
                )
                .execute()
            )
        except (APIError, httpx.HTTPError) as error:
            raise WorkplaceStorageError("작업장 상태를 불러오지 못했습니다.") from error
        return response.data

    def update_state(self, access_token: str, member_id: str, state: dict) -> None:
        """본인 상태만 바꿀 수 있다. 다른 사람 것은 RLS가 막는다."""
        client = self._create_client(access_token)
        try:
            response = (
                client.table("workplace_members")
                .update(state)
                .eq("member_id", member_id)
                .execute()
            )
        except (APIError, httpx.HTTPError) as error:
            raise WorkplaceStorageError("작업장 상태를 저장하지 못했습니다.") from error
        if not response.data:
            raise WorkplaceStorageError("작업장 상태를 저장하지 못했습니다.")

    def find_messages(self, access_token: str, limit: int) -> list[dict]:
        """최근 메시지부터 읽는다."""
        client = self._create_client(access_token)
        try:
            response = (
                client.table("workplace_messages")
                .select("message_id, member_id, content, created_at, file_name, file_size")
                .order("message_id", desc=True)
                .limit(limit)
                .execute()
            )
        except (APIError, httpx.HTTPError) as error:
            raise WorkplaceStorageError("팀 채팅을 불러오지 못했습니다.") from error
        return response.data

    def insert_message(self, access_token: str, member_id: str, content: str, file: dict | None = None) -> None:
        """본인 이름으로만 쓸 수 있다. 다른 사람 이름은 RLS가 막는다. file은 file_path, file_name, file_size다."""
        client = self._create_client(access_token)
        try:
            client.table("workplace_messages").insert(
                {"member_id": member_id, "content": content, **(file or {})}
            ).execute()
        except (APIError, httpx.HTTPError) as error:
            raise WorkplaceStorageError("메시지를 보내지 못했습니다.") from error

    def find_file_path(self, access_token: str, message_id: int) -> str | None:
        """메시지에 붙은 파일의 보관 위치. 메시지나 파일이 없으면 None이다."""
        client = self._create_client(access_token)
        try:
            response = (
                client.table("workplace_messages").select("file_path").eq("message_id", message_id).execute()
            )
        except (APIError, httpx.HTTPError) as error:
            raise WorkplaceStorageError("파일을 불러오지 못했습니다.") from error
        return response.data[0]["file_path"] if response.data else None

    def upload_file(self, access_token: str, file_path: str, file_bytes: bytes) -> None:
        client = self._create_client(access_token)
        try:
            client.storage.from_(CHAT_FILE_BUCKET).upload(
                file_path, file_bytes, {"content-type": "application/octet-stream"}
            )
        except (StorageException, httpx.HTTPError) as error:
            raise WorkplaceStorageError("파일을 올리지 못했습니다.") from error

    def download_file(self, access_token: str, file_path: str) -> bytes:
        client = self._create_client(access_token)
        try:
            return client.storage.from_(CHAT_FILE_BUCKET).download(file_path)
        except (StorageException, httpx.HTTPError) as error:
            raise WorkplaceStorageError("파일을 불러오지 못했습니다.") from error

    def _create_client(self, access_token: str) -> Client:
        if not self.supabase_url or not self.supabase_key:
            raise WorkplaceConfigError("Supabase 환경 변수가 설정되지 않았습니다.")
        client = create_client(
            self.supabase_url,
            self.supabase_key,
            options=ClientOptions(auto_refresh_token=False, persist_session=False),
        )
        client.postgrest.auth(access_token)
        client.options.headers["Authorization"] = f"Bearer {access_token}"  # 파일 보관함(storage)이 쓴다.
        return client
