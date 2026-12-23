from datetime import datetime, timedelta, timezone

from ..model.workplace_response import (
    ChatMessage,
    ChatResponse,
    LocationKey,
    PresenceKey,
    RoleKey,
    WorkplaceMember,
    WorkplaceResponse,
)
from ..repository.workplace_repository import WorkplaceRepository

WORKPLACE_NAME = "작업장"

# 이름, 캐릭터, 방 이름. 목록 순서가 방 번호다. 역할은 각자 골라서 DB에 저장한다.
MEMBERS = [
    ("member_01", "김경식", "hamster", "경식 프로젝트실"),
    ("member_02", "이강산", "koala", "강산 프로젝트실"),
    ("member_03", "서민빈", "duck", "민빈 프로젝트실"),
    ("member_04", "이주은", "dog", "주은 프로젝트실"),
]

# 화면은 10초마다 신호를 보낸다. 가려진 창은 브라우저가 1분에 한 번으로 늦추므로 그보다 길게 잡는다.
ONLINE_WINDOW = timedelta(seconds=90)

# 한 명만 앉을 수 있는 소파 자리.
SOFA_SEATS = {"sofa_1", "sofa_2", "sofa_3", "sofa_4"}

CHAT_LIMIT = 50


class NotTeamMemberError(Exception):
    """로그인은 유효하지만 작업장 팀원이 아닐 때."""


class SeatTakenError(Exception):
    """고른 소파 자리에 다른 팀원이 있을 때."""


class WorkplaceService:

    def __init__(self):
        self.repository = WorkplaceRepository()

    def heartbeat(self, email: str, access_token: str, is_away: bool) -> WorkplaceResponse:
        """접속 신호를 남기고 모두의 상태를 돌려준다. 한참 만에 돌아온 사람은 자기 사무실에서 시작한다."""
        rows, my_row = self._find_rows(email, access_token)
        state: dict = {"is_away": is_away}
        if not self._is_online(my_row):
            state["location"] = "office"
        return self._save_and_build(rows, my_row, access_token, state)

    def move(self, email: str, access_token: str, location: LocationKey) -> WorkplaceResponse:
        """본인 캐릭터를 자기 사무실, 회의실 의자, 공용 로비 자리로 옮긴다."""
        rows, my_row = self._find_rows(email, access_token)
        if location in SOFA_SEATS and any(
            row is not my_row and row["location"] == location and self._is_online(row) for row in rows
        ):
            raise SeatTakenError("다른 팀원이 앉아 있는 자리입니다.")
        return self._save_and_build(rows, my_row, access_token, {"location": location, "is_away": False})

    def change_role(self, email: str, access_token: str, role: RoleKey) -> WorkplaceResponse:
        """본인 역할을 바꾼다. 다시 고를 때까지 다음 로그인에도 그대로 쓴다."""
        rows, my_row = self._find_rows(email, access_token)
        return self._save_and_build(rows, my_row, access_token, {"role": role})

    def get_chat(self, email: str, access_token: str) -> ChatResponse:
        _, my_row = self._find_rows(email, access_token)
        return self._build_chat(my_row, access_token)

    def send_chat(self, email: str, access_token: str, content: str) -> ChatResponse:
        """메시지를 남기고 최근 대화를 돌려준다."""
        _, my_row = self._find_rows(email, access_token)
        self.repository.insert_message(access_token, my_row["member_id"], content)
        return self._build_chat(my_row, access_token)

    def _build_chat(self, my_row: dict, access_token: str) -> ChatResponse:
        names = {member_id: member_name for member_id, member_name, *_ in MEMBERS}
        rows = self.repository.find_messages(access_token, CHAT_LIMIT)
        return ChatResponse(
            messages=[
                ChatMessage(
                    message_id=row["message_id"],
                    member_name=names.get(row["member_id"], "알 수 없음"),
                    content=row["content"],
                    created_at=row["created_at"],
                    is_mine=row["member_id"] == my_row["member_id"],
                )
                for row in reversed(rows)
            ]
        )

    def _find_rows(self, email: str, access_token: str) -> tuple[list[dict], dict]:
        rows = self.repository.find_all(access_token)
        my_row = next((row for row in rows if row["email"] == email), None)
        if my_row is None:
            raise NotTeamMemberError("작업장은 등록된 팀원만 들어올 수 있습니다.")
        return rows, my_row

    def _save_and_build(self, rows: list[dict], my_row: dict, access_token: str, state: dict) -> WorkplaceResponse:
        state["last_seen_at"] = datetime.now(timezone.utc).isoformat()
        self.repository.update_state(access_token, my_row["member_id"], state)
        my_row.update(state)

        rows_by_id = {row["member_id"]: row for row in rows}
        members = []
        for room, (member_id, member_name, character, room_name) in enumerate(MEMBERS):
            row = rows_by_id.get(member_id)
            if row is None:
                continue
            is_online = self._is_online(row)
            members.append(
                WorkplaceMember(
                    member_id=member_id,
                    member_name=member_name,
                    character=character,
                    role=row["role"],
                    room_name=room_name,
                    room=room,
                    presence=self._get_presence(row) if is_online else "offline",
                    location=row["location"] if is_online else "office",
                )
            )
        return WorkplaceResponse(
            workplace_name=WORKPLACE_NAME,
            my_member_id=my_row["member_id"],
            members=members,
        )

    @staticmethod
    def _is_online(row: dict) -> bool:
        if not row["last_seen_at"]:
            return False
        return datetime.now(timezone.utc) - datetime.fromisoformat(row["last_seen_at"]) < ONLINE_WINDOW

    @staticmethod
    def _get_presence(row: dict) -> PresenceKey:
        if row["is_away"]:
            return "away"
        return "meeting" if row["location"] == "meeting" else "online"
