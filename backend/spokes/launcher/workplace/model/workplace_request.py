from typing import Annotated

from pydantic import BaseModel, StringConstraints

from .workplace_response import LocationKey, RoleKey


class HeartbeatRequest(BaseModel):
    is_away: bool  # 작업장 창이 가려져 있으면 True


class LocationRequest(BaseModel):
    location: LocationKey


class RoleRequest(BaseModel):
    role: RoleKey


class ChatRequest(BaseModel):
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
