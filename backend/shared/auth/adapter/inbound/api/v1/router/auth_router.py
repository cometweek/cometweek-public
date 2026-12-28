from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from ..schema.auth_schema import (
    AdminGoogleLoginRequest,
    AdminLoginRequest,
    AdminLoginResponse,
    GoogleLoginConfig,
    GoogleLoginRequest,
    MemberLoginResponse,
    PasswordChangeRequest,
    PasswordChangeResponse,
    SignedInUser,
)
from .....outbound.repositories.supabase_auth_repository import (
    AuthConfigError,
    AuthRejectedError,
    AuthUnavailableError,
    GoogleNotLinkedError,
    PasswordNotAcceptedError,
)
from ......use_cases.interactors.auth_interactor import (
    AuthService,
    GoogleLoginRequiredError,
    NotAdminError,
    NotMemberError,
)

router = APIRouter()
bearer_scheme = HTTPBearer(auto_error=False)


@router.post("/admin/login")
def login_admin(data: AdminLoginRequest) -> AdminLoginResponse:
    if not data.email.strip() or not data.password:
        raise HTTPException(status_code=400, detail="이메일과 비밀번호를 입력해 주세요.")
    try:
        return AuthService().login_admin(data.email, data.password)
    except AuthConfigError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except AuthUnavailableError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    except AuthRejectedError as error:
        raise HTTPException(
            status_code=401, detail="관리자 계정이 아니거나 비밀번호가 올바르지 않습니다."
        ) from error
    except GoogleLoginRequiredError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error


@router.get("/login/google")
def get_google_login_config() -> GoogleLoginConfig:
    return AuthService().get_google_config()


@router.post("/login/google")
def login_member_with_google(data: GoogleLoginRequest) -> MemberLoginResponse:
    try:
        return AuthService().login_member_with_google(data.credential)
    except AuthConfigError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except AuthUnavailableError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    except NotMemberError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    except AuthRejectedError as error:
        raise HTTPException(status_code=401, detail=str(error)) from error


@router.post("/admin/login/google")
def login_admin_with_google(data: AdminGoogleLoginRequest) -> AdminLoginResponse:
    try:
        return AuthService().login_admin_with_google(data.credential, data.password)
    except AuthConfigError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except AuthUnavailableError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    except NotAdminError as error:
        raise HTTPException(status_code=403, detail="관리자로 등록된 구글 계정이 아닙니다.") from error
    except GoogleNotLinkedError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except AuthRejectedError as error:
        raise HTTPException(status_code=401, detail=str(error)) from error


@router.post("/login/password")
def change_password(data: PasswordChangeRequest) -> PasswordChangeResponse:
    try:
        return AuthService().change_password(data.email, data.current_password, data.new_password)
    except AuthConfigError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except AuthUnavailableError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    except PasswordNotAcceptedError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except AuthRejectedError as error:
        raise HTTPException(status_code=401, detail="아이디 또는 비밀번호가 올바르지 않습니다.") from error


def require_admin(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> str:
    """관리자 전용 API에 붙이는 검사. 승인된 토큰을 돌려준다."""
    if credentials is None:
        raise HTTPException(status_code=401, detail="관리자 로그인이 필요합니다.")
    try:
        AuthService().verify_admin(credentials.credentials)
    except AuthConfigError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except AuthUnavailableError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    except AuthRejectedError as error:
        raise HTTPException(
            status_code=401, detail="로그인이 만료되었습니다. 다시 로그인해 주세요."
        ) from error
    except (NotAdminError, GoogleLoginRequiredError) as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    return credentials.credentials


def require_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> SignedInUser:
    """로그인한 사용자만 통과시키는 검사. 이메일과 토큰을 돌려준다."""
    if credentials is None:
        raise HTTPException(status_code=401, detail="로그인이 필요합니다.")
    try:
        return AuthService().verify_user(credentials.credentials)
    except AuthConfigError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except AuthUnavailableError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    except AuthRejectedError as error:
        raise HTTPException(
            status_code=401, detail="로그인이 만료되었습니다. 다시 로그인해 주세요."
        ) from error
