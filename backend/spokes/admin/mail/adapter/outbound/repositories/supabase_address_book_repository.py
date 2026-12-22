import os

import httpx
from postgrest.exceptions import APIError
from supabase import ClientOptions, create_client


class AddressBookConfigError(Exception):
    """필수 환경변수가 없을 때."""


class AddressBookFetchError(Exception):
    """Supabase에서 주소록을 읽지 못했을 때."""


class SupabaseAddressBookRepository:

    def __init__(self):
        self.supabase_url = os.environ.get("SUPABASE_URL", "").strip()
        self.supabase_key = os.environ.get("SUPABASE_KEY", "").strip()

    def find_all(self, access_token: str) -> list[dict]:
        """확인된 관리자 토큰의 권한(RLS)으로 users 테이블을 읽는다."""
        if not self.supabase_url or not self.supabase_key:
            raise AddressBookConfigError("Supabase 환경 변수가 설정되지 않았습니다.")

        client = create_client(
            self.supabase_url,
            self.supabase_key,
            options=ClientOptions(auto_refresh_token=False, persist_session=False),
        )
        client.postgrest.auth(access_token)
        try:
            response = (
                client.table("users")
                .select("name, email, team, role_")
                .order("team")
                .order("name")
                .execute()
            )
        except (APIError, httpx.HTTPError) as error:
            raise AddressBookFetchError("주소록을 불러오지 못했습니다.") from error
        return response.data
