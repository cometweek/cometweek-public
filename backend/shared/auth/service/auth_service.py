from ..model.auth_model import AdminLoginResponse, AdminUser, PasswordChangeResponse, SignedInUser
from ..repository.auth_repository import AuthRejectedError, AuthRepository, PasswordNotAcceptedError

ADMIN_EMAIL = "well@cometweek.com"


class NotAdminError(Exception):
    """로그인은 유효하지만 관리자 계정이 아닐 때."""


class AuthService:

    def __init__(self):
        self.repository = AuthRepository()

    def login_admin(self, email: str, password: str) -> AdminLoginResponse:
        """관리자 이메일과 등록된 비밀번호가 모두 맞을 때만 승인한다."""
        if not self._is_admin(email):
            raise AuthRejectedError("관리자 계정이 아닙니다.")
        response = self.repository.sign_in(ADMIN_EMAIL, password)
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

    @staticmethod
    def _is_admin(email: str | None) -> bool:
        return (email or "").strip().lower() == ADMIN_EMAIL
