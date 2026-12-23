from datetime import datetime
from typing import Literal

from pydantic import BaseModel

CharacterKey = Literal["dog", "hamster", "koala", "duck"]
RoleKey = Literal["DEV", "DBA", "AA", "FE"]
LocationKey = Literal["office", "meeting", "sofa_1", "sofa_2", "sofa_3", "sofa_4", "coffee", "water", "snack"]
PresenceKey = Literal["online", "offline", "meeting", "away"]


class WorkplaceMember(BaseModel):
    member_id: str
    member_name: str
    character: CharacterKey
    role: RoleKey
    room_name: str
    room: int  # 방 번호 (0 = 왼쪽 위, 1 = 오른쪽 위, 2 = 왼쪽 아래, 3 = 오른쪽 아래)
    presence: PresenceKey
    location: LocationKey  # 캐릭터가 있는 곳. 미접속이면 항상 자기 사무실이다.


class WorkplaceResponse(BaseModel):
    workplace_name: str
    my_member_id: str
    members: list[WorkplaceMember]


class ChatMessage(BaseModel):
    message_id: int
    member_name: str
    content: str
    created_at: datetime
    is_mine: bool


class ChatResponse(BaseModel):
    messages: list[ChatMessage]  # 오래된 것부터
