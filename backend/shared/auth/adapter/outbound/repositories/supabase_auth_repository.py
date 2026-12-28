import os

import httpx
from supabase import Client, ClientOptions, create_client
from supabase_auth.errors import AuthApiError, AuthError, AuthRetryableError
from supabase_auth.types import AuthResponse, User


class AuthConfigError(Exception):
    """필수 환경변수가 없을 때."""


class AuthRejectedError(Exception):
    """Supabase가 로그인이나 토큰을 승인하지 않았을 때."""


class GoogleNotLinkedError(Exception):
    """구글 계정과 연결된 Supabase 계정이 없을 때."""


class PasswordNotAcceptedError(Exception):
    """새 비밀번호가 너무 쉽거나 지금 것과 같을 때."""


class AuthUnavailableError(Exception):
    """Supabase 인증 서버에 연결하지 못했을 때."""


class AuthRepository:

    def __init__(self):
        self.supabase_url = os.environ.get("SUPABASE_URL", "").strip()
        self.supabase_key = os.environ.get("SUPABASE_KEY", "").strip()
        self.google_client_id = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
        self.admin_google_email = os.environ.get("ADMIN_GOOGLE_EMAIL", "").strip().lower()

    def sign_in(self, email: str, password: str) -> AuthResponse:
        client = self._create_client()
        try:
            return client.auth.sign_in_with_password({"email": email, "password": password})
        except AuthRetryableError as error:
            raise AuthUnavailableError("슈파베이스 인증 서버에 연결할 수 없습니다.") from error
        except AuthError as error:
            raise AuthRejectedError("로그인이 승인되지 않았습니다.") from error

    def sign_in_with_google(self, credential: str) -> AuthResponse:
        """구글 ID 토큰의 서명과 발급 대상은 Supabase가 확인한다."""
        client = self._create_client()
        try:
            return client.auth.sign_in_with_id_token({"provider": "google", "token": credential})
        except AuthRetryableError as error:
            raise AuthUnavailableError("슈파베이스 인증 서버에 연결할 수 없습니다.") from error
        except AuthApiError as error:
            # 신규 가입을 막아 두었으므로, 연결되지 않은 구글 계정은 가입 거부로 돌아온다.
            if error.code == "signup_disabled":
                raise GoogleNotLinkedError("구글 계정이 아직 연결되지 않았습니다.") from error
            raise AuthRejectedError("구글 로그인이 승인되지 않았습니다.") from error
        except AuthError as error:
            raise AuthRejectedError("구글 로그인이 승인되지 않았습니다.") from error

    def link_google(self, access_token: str, credential: str) -> None:
        """로그인한 계정에 구글 계정을 연결한다. SDK에 ID 토큰 연결 기능이 없어 직접 호출한다."""
        try:
            response = httpx.post(
                f"{self.supabase_url.rstrip('/')}/auth/v1/token",
                params={"grant_type": "id_token"},
                headers={"apikey": self.supabase_key, "Authorization": f"Bearer {access_token}"},
                json={"provider": "google", "id_token": credential, "link_identity": True},
                timeout=15,
            )
        except httpx.HTTPError as error:
            raise AuthUnavailableError("슈파베이스 인증 서버에 연결할 수 없습니다.") from error
        if response.status_code >= 500:
            raise AuthUnavailableError("슈파베이스 인증 서버에 연결할 수 없습니다.")
        if response.is_error:
            raise AuthRejectedError("구글 계정을 연결하지 못했습니다.")

    def change_password(self, email: str, current_password: str, new_password: str) -> str:
        """지금 비밀번호로 로그인한 뒤 본인 비밀번호를 바꾸고, 새 토큰을 돌려준다."""
        client = self._create_client()
        credentials = {"email": email, "password": current_password}
        try:
            client.auth.sign_in_with_password(credentials)
        except AuthRetryableError as error:
            raise AuthUnavailableError("슈파베이스 인증 서버에 연결할 수 없습니다.") from error
        except AuthError as error:
            raise AuthRejectedError("로그인이 승인되지 않았습니다.") from error

        try:
            client.auth.update_user({"password": new_password, "data": {"must_change_password": False}})
        except AuthApiError as error:
            if error.code in ("weak_password", "same_password"):
                raise PasswordNotAcceptedError(
                    "지금 비밀번호와 다르고 추측하기 어려운 비밀번호로 정해 주세요."
                ) from error
            raise AuthUnavailableError("비밀번호를 바꾸지 못했습니다.") from error
        except AuthError as error:
            raise AuthUnavailableError("비밀번호를 바꾸지 못했습니다.") from error

        response = self.sign_in(email, new_password)
        if not response.session:
            raise AuthRejectedError("로그인이 승인되지 않았습니다.")
        return response.session.access_token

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
