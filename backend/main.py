#메인 python
import os
import re
from pathlib import Path
import resend
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import ClientOptions, create_client
from supabase_auth.errors import AuthError, AuthRetryableError

try:
    from spokes.workspace.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router
except ImportError:
    from backend.spokes.workspace.titanic.adapter.inbound.api.v1.router.titanic_router import router as titanic_router

try:
    from spokes.launcher.feature.adapter.inbound.api.v1.router.feature_router import (
        router as feature_router,
    )
except ImportError:
    from backend.spokes.launcher.feature.adapter.inbound.api.v1.router.feature_router import (
        router as feature_router,
    )

try:
    from spokes.workspace.seoul.adapter.controller.map_controller import router as map_router
except ImportError:
    from backend.spokes.workspace.seoul.adapter.controller.map_controller import router as map_router

try:
    from spokes.workspace.seoul.adapter.controller.seoul_controller import router as seoul_router
except ImportError:
    from backend.spokes.workspace.seoul.adapter.controller.seoul_controller import router as seoul_router

try:
    from spokes.admin.mail.adapter.inbound.api.v1.router.mail_router import (
        router as mail_router,
    )
except ImportError:
    from backend.spokes.admin.mail.adapter.inbound.api.v1.router.mail_router import (
        router as mail_router,
    )

try:
    from spokes.admin.mail.adapter.inbound.api.v1.schema.mail_response_schema import (
        MailResponse,
    )
    from spokes.admin.mail.use_cases.interactors.mail_interactor import (
        MailConfigError,
        MailSendError,
        MailService,
    )
except ImportError:
    from backend.spokes.admin.mail.adapter.inbound.api.v1.schema.mail_response_schema import (
        MailResponse,
    )
    from backend.spokes.admin.mail.use_cases.interactors.mail_interactor import (
        MailConfigError,
        MailSendError,
        MailService,
    )

try:
    from shared.auth.adapter.inbound.api.v1.router.auth_router import (
        require_admin,
        router as auth_router,
    )
    from spokes.admin.mail.adapter.inbound.api.v1.router.address_book_router import (
        router as address_book_router,
    )
except ImportError:
    from backend.shared.auth.adapter.inbound.api.v1.router.auth_router import (
        require_admin,
        router as auth_router,
    )
    from backend.spokes.admin.mail.adapter.inbound.api.v1.router.address_book_router import (
        router as address_book_router,
    )

try:
    from spokes.launcher.office.adapter.inbound.api.v1.router.office_router import (
        router as office_router,
    )
except ImportError:
    from backend.spokes.launcher.office.adapter.inbound.api.v1.router.office_router import (
        router as office_router,
    )

try:
    from spokes.launcher.workplace.adapter.inbound.api.v1.router.workplace_router import (
        router as workplace_router,
    )
except ImportError:
    from backend.spokes.launcher.workplace.adapter.inbound.api.v1.router.workplace_router import (
        router as workplace_router,
    )

try:
    from hub.orchestrator.adapter.inbound.api.orchestrator_router import router as orchestrator_router
except ImportError:
    from backend.hub.orchestrator.adapter.inbound.api.orchestrator_router import router as orchestrator_router

load_dotenv(Path(__file__).resolve().parent / ".env")

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")

DEFAULT_ALLOWED_ORIGINS = [
    "https://cometweek.com",
    "https://www.cometweek.com",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://localhost:3000",
]


def _get_allowed_origins() -> list[str]:
    """Combine default local/production origins with comma-separated CORS_ORIGINS."""
    raw_extra = os.environ.get("CORS_ORIGINS", "")
    extra_origins = [
        origin.strip().rstrip("/")
        for origin in raw_extra.split(",")
        if origin.strip()
    ]
    return list(dict.fromkeys([*DEFAULT_ALLOWED_ORIGINS, *extra_origins]))


app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_allowed_origins(),
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
    #리스트(배열, array)
)
app.include_router(titanic_router)
app.include_router(feature_router)
app.include_router(map_router)
app.include_router(seoul_router)
app.include_router(mail_router)
app.include_router(address_book_router)
app.include_router(auth_router)
app.include_router(office_router, dependencies=[Depends(require_admin)])
app.include_router(orchestrator_router, dependencies=[Depends(require_admin)])
app.include_router(workplace_router)


@app.get("/")
@app.get("/health")
def health_check():
    """Return service health status for hosting readiness checks."""
    return {"ok": True}


class LoginRequest(BaseModel):
    email: str
    password: str


def _create_supabase_auth_client():
    """Create a stateless Supabase client per auth request."""
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise HTTPException(
            status_code=500,
            detail="Supabase 환경 변수가 설정되지 않았습니다.",
        )
    return create_client(
        SUPABASE_URL,
        SUPABASE_KEY,
        options=ClientOptions(auto_refresh_token=False, persist_session=False),
    )


@app.post("/login")
def login(data: LoginRequest):
    """Verify email and password against Supabase Auth before granting login."""
    email = data.email.strip()
    if not email or not data.password:
        raise HTTPException(
            status_code=400, detail="이메일과 비밀번호를 입력해 주세요."
        )

    # 프론트에서 넘어온 이메일과 진입시간을 작성하는 로그

    print(f"Attempting login for email: {email}")

    client = _create_supabase_auth_client()
    try:
        auth_response = client.auth.sign_in_with_password(
            {"email": email, "password": data.password}
        )
    except AuthRetryableError as exc:
        # 접속 실패도 AuthError 하위 예외라서, 비밀번호 오류(401)로 처리되지 않게 먼저 잡는다.
        raise HTTPException(
            status_code=502,
            detail="슈파베이스 인증 서버에 연결할 수 없습니다.",
        ) from exc
    except AuthError as exc:
        if getattr(exc, "code", None) == "email_not_confirmed":
            raise HTTPException(
                status_code=403,
                detail="이메일 인증이 완료되지 않은 계정입니다.",
            ) from exc
        raise HTTPException(
            status_code=401,
            detail="아이디 또는 비밀번호가 올바르지 않습니다.",
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="슈파베이스 인증 서버에 연결할 수 없습니다.",
        ) from exc

    if not auth_response.user or not auth_response.session:
        raise HTTPException(
            status_code=401,
            detail="슈파베이스 인증 승인을 받지 못했습니다.",
        )

    # 임시 비밀번호면 새 비밀번호를 정할 때까지 토큰을 주지 않는다. (/login/password)
    if (auth_response.user.user_metadata or {}).get("must_change_password"):
        return {"ok": True, "must_change_password": True}

    return {
        "ok": True,
        "must_change_password": False,
        "user": {
            "id": auth_response.user.id,
            "email": auth_response.user.email,
        },
        "access_token": auth_response.session.access_token,
    }


resend.api_key = os.getenv("RESEND_API_KEY")

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class SendEmailRequest(BaseModel):
    to: str
    subject: str
    content: str


@app.post("/send-email", dependencies=[Depends(require_admin)])
def send_email(data: SendEmailRequest) -> MailResponse:
    """메일 관리 화면에서 작성한 메일을 Resend로 발송한다."""
    to = data.to.strip()
    subject = data.subject.strip()
    content = data.content.strip()
    if not EMAIL_PATTERN.match(to):
        raise HTTPException(status_code=400, detail="받는 사람 이메일 형식이 올바르지 않습니다.")
    if not subject or not content:
        raise HTTPException(status_code=400, detail="제목과 내용을 입력해 주세요.")

    try:
        return MailService().send_email(to, subject, content)
    except MailConfigError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except MailSendError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
