from datetime import datetime
from typing import Literal

from pydantic import BaseModel

CharacterKey = Literal["dog", "hamster", "koala", "duck"]
RoleKey = Literal["DEV", "DBA", "AA", "FE"]
LocationKey = Literal[
    "office", "meeting", "sofa_1", "sofa_2", "sofa_3", "sofa_4", "coffee", "water", "snack",
    "free",  # 마우스로 옮긴 자리
    "guest_1", "guest_2", "guest_3", "guest_4",  # 방마다 하나씩 있는 보조 의자
    "host_1", "host_2", "host_3", "host_4",  # 주인이 비운 방의 주인 의자
]
EmoteKey = Literal["happy", "laugh", "surprise", "sad", "angry", "love"]
InteractionKey = Literal["talk", "tussle"]
PresenceKey = Literal["online", "offline", "meeting", "away"]


class MemberInteraction(BaseModel):
    interaction: InteractionKey
    target_member_id: str


class WorkplaceMember(BaseModel):
    member_id: str
    agent_name: str
    character: CharacterKey
    role: RoleKey
    room_name: str
    room: int  # 방 번호 (0 = 왼쪽 위, 1 = 오른쪽 위, 2 = 왼쪽 아래, 3 = 오른쪽 아래)
    presence: PresenceKey
    location: LocationKey  # 캐릭터가 있는 곳. 미접속이면 항상 자기 사무실이다.
    position_x: int | None  # location이 free일 때만 있다.
    position_y: int | None
    emote: EmoteKey | None  # 방금 고른 감정. 잠시 뒤 사라진다.
    interaction: MemberInteraction | None  # 방금 건 말이나 장난. 잠시 뒤 사라진다.


class WorkplaceResponse(BaseModel):
    workplace_name: str
    my_member_id: str
    members: list[WorkplaceMember]


class LeaveResponse(BaseModel):
    ok: bool


class ChatMessage(BaseModel):
    message_id: int
    member_name: str
    content: str
    created_at: datetime
    is_mine: bool


class ChatResponse(BaseModel):
    messages: list[ChatMessage]  # 오래된 것부터
