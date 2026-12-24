from datetime import datetime
from typing import Literal

from pydantic import BaseModel

CharacterKey = Literal[
    "dog", "hamster", "koala", "duck", "otter", "hedgehog", "sheep", "red_panda", "pig", "tiger",
    "bear", "squirrel", "rabbit", "cat", "fox", "penguin", "owl", "deer",
]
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
    interaction_text: str | None  # 말 걸기 말풍선에 적은 글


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
    emote_at: datetime | None  # 감정을 고른 시각. 같은 감정을 다시 골랐는지 구분한다.
    interaction: MemberInteraction | None  # 지금 걸고 있는 말이나 장난. 상대와 멀어지면 끝난다.


class WorkplaceResponse(BaseModel):
    workplace_name: str
    my_member_id: str
    members: list[WorkplaceMember]


class LeaveResponse(BaseModel):
    ok: bool


class ChatFile(BaseModel):
    file_name: str
    file_size: int  # 바이트


class ChatMessage(BaseModel):
    message_id: int
    member_name: str
    character: CharacterKey | None  # 보낸 사람이 지금 고른 캐릭터
    role: RoleKey | None  # 보낸 사람이 지금 고른 역할
    content: str  # 파일만 보냈으면 빈 문자열
    file: ChatFile | None  # 함께 보낸 파일
    created_at: datetime
    is_mine: bool


class ChatResponse(BaseModel):
    messages: list[ChatMessage]  # 오래된 것부터
