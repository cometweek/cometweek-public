from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints, model_validator

from .workplace_response_schema import EmoteKey, InteractionKey, LocationKey, RoleKey


class HeartbeatRequest(BaseModel):
    is_away: bool  # 작업장 창이 가려져 있으면 True


class LeaveRequest(BaseModel):
    is_logout: bool  # 로그아웃이면 True, 창을 닫거나 다른 화면으로 갔으면 False


class LocationRequest(BaseModel):
    location: LocationKey
    # 마우스로 옮긴 자리(free)의 배치도 좌표
    position_x: int | None = Field(default=None, ge=0, le=1460)
    position_y: int | None = Field(default=None, ge=0, le=914)

    @model_validator(mode="after")
    def check_position(self) -> "LocationRequest":
        if self.location == "free" and (self.position_x is None or self.position_y is None):
            raise ValueError("자유 위치에는 좌표가 필요합니다.")
        return self


class AgentNameRequest(BaseModel):
    agent_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=8)]


class EmoteRequest(BaseModel):
    emote: EmoteKey


class InteractionRequest(BaseModel):
    interaction: InteractionKey
    target_member_id: str


class RoleRequest(BaseModel):
    role: RoleKey


class ChatRequest(BaseModel):
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
