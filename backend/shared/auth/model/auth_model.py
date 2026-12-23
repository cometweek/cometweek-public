from pydantic import BaseModel, Field


class AdminLoginRequest(BaseModel):
    email: str
    password: str


class AdminUser(BaseModel):
    id: str
    email: str


class AdminLoginResponse(BaseModel):
    ok: bool
    user: AdminUser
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
