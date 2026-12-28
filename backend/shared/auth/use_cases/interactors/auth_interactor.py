import base64
import json

from supabase_auth.types import AuthResponse

from ...adapter.inbound.api.v1.schema.auth_schema import (
    AdminLoginResponse,
    AdminUser,
    GoogleLoginConfig,
    MemberLoginResponse,
    PasswordChangeResponse,
    SignedInUser,
)
from ...adapter.outbound.repositories.supabase_auth_repository import (
    AuthConfigError,
    AuthRejectedError,
    AuthRepository,
    GoogleNotLinkedError,
    PasswordNotAcceptedError,
)

ADMIN_EMAIL = "well@cometweek.com"


class NotAdminError(Exception):
    """로그인은 유효하지만 관리자 계정이 아닐 때."""


class NotMemberError(Exception):
    """구글 계정은 유효하지만 Supabase에 등록된 이메일이 아닐 때."""


class GoogleLoginRequiredError(Exception):
    """관리자가 구글이 아닌 방법으로 로그인했을 때."""


class AuthService:

    def __init__(self):
        self.repository = AuthRepository()

    def login_admin(self, email: str, password: str) -> AdminLoginResponse:
        """구글 로그인을 등록하기 전까지만 쓰는 관리자 비밀번호 로그인."""
        if self.repository.google_client_id:
            raise GoogleLoginRequiredError("관리자는 구글 계정으로만 로그인할 수 있습니다.")
        if not self._is_admin(email):
            raise AuthRejectedError("관리자 계정이 아닙니다.")
        return self._approve_admin(self.repository.sign_in(ADMIN_EMAIL, password))

    def get_google_config(self) -> GoogleLoginConfig:
        return GoogleLoginConfig(client_id=self.repository.google_client_id or None)

    def login_member_with_google(self, credential: str) -> MemberLoginResponse:
        """Supabase에 이미 있는 계정만 승인한다. 이메일이 같으면 Supabase가 그 계정에 구글을 연결한다.

        없는 이메일을 거르는 일은 Supabase의 신규 가입 차단 설정이 맡는다. 가입을 허용하면 누구나 들어올 수 있다.
        """
        try:
            response = self.repository.sign_in_with_google(credential)
        except GoogleNotLinkedError as error:
            raise NotMemberError("멤버십에 등록된 구글 계정이 아닙니다.") from error
        if not response.user or not response.session:
            raise AuthRejectedError("슈파베이스 인증 승인을 받지 못했습니다.")
        access_token = response.session.access_token
        # 관리자 API가 토큰을 확인하는 기준(verify_admin)과 같아야 한다.
        is_admin = self._is_admin(response.user.email) and self._is_google_login(access_token)
        return MemberLoginResponse(ok=True, is_admin=is_admin, access_token=access_token)

    def login_admin_with_google(self, credential: str, password: str | None) -> AdminLoginResponse:
        """관리자의 구글 계정만 승인한다. 비밀번호가 오면 관리자 계정에 구글 계정을 먼저 연결한다."""
        if not self.repository.admin_google_email:
            raise AuthConfigError("관리자 구글 계정이 설정되지 않았습니다.")
        # 다른 사람의 구글 계정은 Supabase에 계정이 만들어지지 않게 먼저 거른다. 진짜 토큰인지는 Supabase가 확인한다.
        google_email = str(self._read_claims(credential).get("email") or "").strip().lower()
        if google_email != self.repository.admin_google_email:
            raise NotAdminError("관리자 계정이 아닙니다.")
        if password:
            self._link_google(credential, password)
        return self._approve_admin(self.repository.sign_in_with_google(credential))

    def _link_google(self, credential: str, password: str) -> None:
        try:
            response = self.repository.sign_in(ADMIN_EMAIL, password)
        except AuthRejectedError as error:
            raise AuthRejectedError("관리자 비밀번호가 올바르지 않습니다.") from error
        self.repository.link_google(self._approve_admin(response).access_token, credential)

    def _approve_admin(self, response: AuthResponse) -> AdminLoginResponse:
        if not response.user or not response.session or not self._is_admin(response.user.email):
            raise AuthRejectedError("슈파베이스 인증 승인을 받지 못했습니다.")
        return AdminLoginResponse(
            ok=True,
            user=AdminUser(id=response.user.id, email=ADMIN_EMAIL),
            access_token=response.session.access_token,
        )

    def verify_admin(self, access_token: str) -> None:
        """토큰의 주인이 관리자인지 Supabase에 확인한다."""
        user = self.repository.find_user(access_token)
        if not user:
            raise AuthRejectedError("토큰이 승인되지 않았습니다.")
        if not self._is_admin(user.email):
            raise NotAdminError("관리자 계정이 아닙니다.")
        if self.repository.google_client_id and not self._is_google_login(access_token):
            raise GoogleLoginRequiredError("관리자는 구글 계정으로만 로그인할 수 있습니다.")

    def change_password(self, email: str, current_password: str, new_password: str) -> PasswordChangeResponse:
        """임시 비밀번호를 본인이 정한 비밀번호로 바꾸고 로그인을 마친다."""
        if new_password == current_password:
            raise PasswordNotAcceptedError("지금 비밀번호와 다른 비밀번호로 정해 주세요.")
        access_token = self.repository.change_password(email.strip(), current_password, new_password)
        return PasswordChangeResponse(ok=True, access_token=access_token)

    def verify_user(self, access_token: str) -> SignedInUser:
        """토큰의 주인이 이메일 인증까지 마친 사용자인지 Supabase에 확인한다."""
        user = self.repository.find_user(access_token)
        if not user or not user.email or not user.email_confirmed_at:
            raise AuthRejectedError("토큰이 승인되지 않았습니다.")
        return SignedInUser(email=user.email.strip().lower(), access_token=access_token)

    def _is_google_login(self, access_token: str) -> bool:
        """Supabase가 이미 확인한 토큰에서 로그인 방법을 읽는다."""
        methods = self._read_claims(access_token).get("amr") or []
        return any(isinstance(item, dict) and item.get("method") == "oauth" for item in methods)

    @staticmethod
    def _read_claims(token: str) -> dict:
        """토큰에 적힌 내용. 서명은 확인하지 않으므로 이것만으로 승인하지 않는다."""
        try:
            payload = token.split(".")[1]
            claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        except (IndexError, ValueError):
            return {}
        return claims if isinstance(claims, dict) else {}

    @staticmethod
    def _is_admin(email: str | None) -> bool:
        return (email or "").strip().lower() == ADMIN_EMAIL
