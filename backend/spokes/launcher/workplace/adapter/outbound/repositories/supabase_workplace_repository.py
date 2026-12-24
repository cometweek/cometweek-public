import os

import httpx
from postgrest.exceptions import APIError
from supabase import Client, ClientOptions, create_client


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
                .select("message_id, member_id, content, created_at")
                .order("message_id", desc=True)
                .limit(limit)
                .execute()
            )
        except (APIError, httpx.HTTPError) as error:
            raise WorkplaceStorageError("팀 채팅을 불러오지 못했습니다.") from error
        return response.data

    def insert_message(self, access_token: str, member_id: str, content: str) -> None:
        """본인 이름으로만 쓸 수 있다. 다른 사람 이름은 RLS가 막는다."""
        client = self._create_client(access_token)
        try:
            client.table("workplace_messages").insert({"member_id": member_id, "content": content}).execute()
        except (APIError, httpx.HTTPError) as error:
            raise WorkplaceStorageError("메시지를 보내지 못했습니다.") from error

    def _create_client(self, access_token: str) -> Client:
        if not self.supabase_url or not self.supabase_key:
            raise WorkplaceConfigError("Supabase 환경 변수가 설정되지 않았습니다.")
        client = create_client(
            self.supabase_url,
            self.supabase_key,
            options=ClientOptions(auto_refresh_token=False, persist_session=False),
        )
        client.postgrest.auth(access_token)
        return client
