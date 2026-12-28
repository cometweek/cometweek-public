from pydantic import BaseModel, Field


class AdminLoginRequest(BaseModel):
    email: str
    password: str


class GoogleLoginRequest(BaseModel):
    credential: str = Field(min_length=1, max_length=4096)  # 구글이 발급한 ID 토큰


class AdminGoogleLoginRequest(GoogleLoginRequest):
    password: str | None = Field(default=None, min_length=1, max_length=72)  # 처음 한 번 계정을 연결할 때만 쓴다.


class GoogleLoginConfig(BaseModel):
    client_id: str | None  # 공개해도 되는 값. 등록 전이면 없다.


class AdminUser(BaseModel):
    id: str
    email: str


class AdminLoginResponse(BaseModel):
    ok: bool
    user: AdminUser
    access_token: str


class MemberLoginResponse(BaseModel):
    ok: bool
    is_admin: bool  # 관리자 화면까지 쓸 수 있는 로그인인지
    access_token: str


class PasswordChangeRequest(BaseModel):
    email: str
    current_password: str
    # Supabase가 쓰는 bcrypt는 72바이트까지만 구분한다.
    new_password: str = Field(min_length=8, max_length=72)


class PasswordChangeResponse(BaseModel):
    ok: bool
    access_token: str


class SignedInUser(BaseModel):
    email: str
    access_token: str
