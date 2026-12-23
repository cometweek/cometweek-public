from pydantic import BaseModel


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


class SignedInUser(BaseModel):
    email: str
    access_token: str
