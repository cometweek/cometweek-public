import os

from supabase import Client, ClientOptions, create_client
from supabase_auth.errors import AuthError, AuthRetryableError
from supabase_auth.types import AuthResponse, User


class AuthConfigError(Exception):
    """필수 환경변수가 없을 때."""


class AuthRejectedError(Exception):
    """Supabase가 로그인이나 토큰을 승인하지 않았을 때."""


class AuthUnavailableError(Exception):
    """Supabase 인증 서버에 연결하지 못했을 때."""


class AuthRepository:

    def __init__(self):
        self.supabase_url = os.environ.get("SUPABASE_URL", "").strip()
        self.supabase_key = os.environ.get("SUPABASE_KEY", "").strip()

    def sign_in(self, email: str, password: str) -> AuthResponse:
        client = self._create_client()
        try:
            return client.auth.sign_in_with_password({"email": email, "password": password})
        except AuthRetryableError as error:
            raise AuthUnavailableError("슈파베이스 인증 서버에 연결할 수 없습니다.") from error
        except AuthError as error:
            raise AuthRejectedError("로그인이 승인되지 않았습니다.") from error

    def find_user(self, access_token: str) -> User | None:
        client = self._create_client()
        try:
            response = client.auth.get_user(access_token)
        except AuthRetryableError as error:
            raise AuthUnavailableError("슈파베이스 인증 서버에 연결할 수 없습니다.") from error
        except AuthError as error:
            raise AuthRejectedError("토큰이 승인되지 않았습니다.") from error
        return response.user if response else None

    def _create_client(self) -> Client:
        if not self.supabase_url or not self.supabase_key:
            raise AuthConfigError("Supabase 환경 변수가 설정되지 않았습니다.")
        return create_client(
            self.supabase_url,
            self.supabase_key,
            options=ClientOptions(auto_refresh_token=False, persist_session=False),
        )
