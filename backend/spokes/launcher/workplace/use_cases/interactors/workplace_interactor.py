from datetime import datetime, timedelta, timezone

from ...adapter.inbound.api.v1.schema.workplace_response_schema import (
    ChatMessage,
    ChatResponse,
    EmoteKey,
    InteractionKey,
    LeaveResponse,
    LocationKey,
    MemberInteraction,
    PresenceKey,
    RoleKey,
    WorkplaceMember,
    WorkplaceResponse,
)
from ...adapter.outbound.repositories.supabase_workplace_repository import WorkplaceRepository

WORKPLACE_NAME = "작업장"

# 이름(팀 채팅에 쓴다), 캐릭터, 방 이름. 목록 순서가 방 번호다. 역할은 각자 골라서 DB에 저장한다.
MEMBERS = [
    ("member_01", "김경식", "hamster", "경식 프로젝트실"),
    ("member_02", "이강산", "koala", "강산 프로젝트실"),
    ("member_03", "서민빈", "duck", "민빈 프로젝트실"),
    ("member_04", "이주은", "dog", "주은 프로젝트실"),
]

# 화면은 보일 때 5초, 가려졌을 때 15초마다 신호를 보낸다. 가려진 창은 브라우저가 1분에 한 번으로 늦추므로 그보다 길게 잡는다.
ONLINE_WINDOW = timedelta(seconds=90)

# 창을 닫은 사람을 접속 중으로 두는 시간. 새로고침이거나 다른 창이 열려 있으면 다음 신호가 와서 자리가 유지된다.
CLOSE_GRACE = timedelta(seconds=12)

# 감정과 상호작용을 보여주는 시간. 다른 사람 화면이 5초마다 갱신되므로 그보다 길게 잡는다.
EFFECT_WINDOW = timedelta(seconds=9)

# 한 명만 앉을 수 있는 자리: 소파, 방마다 있는 보조 의자(guest), 주인이 비운 의자(host).
SINGLE_SEATS = {f"{kind}_{number}" for kind in ("sofa", "guest", "host") for number in range(1, 5)}

CHAT_LIMIT = 50


class NotTeamMemberError(Exception):
    """로그인은 유효하지만 작업장 팀원이 아닐 때."""


class SeatTakenError(Exception):
    """고른 자리에 다른 팀원이 있을 때."""


class TargetUnavailableError(Exception):
    """말을 걸 상대가 접속해 있지 않을 때."""


class WorkplaceService:

    def __init__(self):
        self.repository = WorkplaceRepository()

    def heartbeat(self, email: str, access_token: str, is_away: bool) -> WorkplaceResponse:
        """접속 신호를 남기고 모두의 상태를 돌려준다. 한참 만에 돌아온 사람은 자기 사무실에서 시작한다."""
        rows, my_row = self._find_rows(email, access_token)
        state: dict = {"is_away": is_away}
        if not self._is_online(my_row):
            state["location"] = "office"
        elif (location := self._get_location(my_row, rows)) != my_row["location"]:
            # 앉아 있던 의자의 주인이 돌아왔을 때만 비켜난 자리를 저장한다.
            state["location"] = location
        return self._save_and_build(rows, my_row, access_token, state)

    def leave(self, email: str, access_token: str, is_logout: bool) -> LeaveResponse:
        """로그아웃하면 바로, 창을 닫으면 잠시 뒤에 미접속으로 바뀌게 한다."""
        _, my_row = self._find_rows(email, access_token)
        last_seen_at = None
        if not is_logout:
            if not self._is_online(my_row):
                return LeaveResponse(ok=True)
            last_seen_at = (datetime.now(timezone.utc) - ONLINE_WINDOW + CLOSE_GRACE).isoformat()
        self.repository.update_state(access_token, my_row["member_id"], {"last_seen_at": last_seen_at})
        return LeaveResponse(ok=True)

    def move(
        self,
        email: str,
        access_token: str,
        location: LocationKey,
        position_x: int | None = None,
        position_y: int | None = None,
    ) -> WorkplaceResponse:
        """본인 캐릭터를 의자나 로비 자리, 또는 마우스로 고른 곳으로 옮긴다."""
        rows, my_row = self._find_rows(email, access_token)
        if location in SINGLE_SEATS and any(
            row is not my_row and self._is_online(row) and self._get_location(row, rows) == location for row in rows
        ):
            raise SeatTakenError("다른 팀원이 앉아 있는 자리입니다.")
        if location.startswith("host_"):
            owner = self._find_owner(location, rows)
            if owner is my_row:
                location = "office"
            elif owner and self._is_in_office(owner):
                raise SeatTakenError("방 주인이 앉아 있는 자리입니다.")
        is_free = location == "free"
        state = {
            "location": location,
            "position_x": position_x if is_free else None,
            "position_y": position_y if is_free else None,
            "is_away": False,
            "interaction": None,
        }
        return self._save_and_build(rows, my_row, access_token, state)

    def change_agent_name(self, email: str, access_token: str, agent_name: str) -> WorkplaceResponse:
        """본인 에이전트 이름을 바꾼다. 다시 바꿀 때까지 다음 로그인에도 그대로 쓴다."""
        rows, my_row = self._find_rows(email, access_token)
        return self._save_and_build(rows, my_row, access_token, {"agent_name": agent_name})

    def show_emote(self, email: str, access_token: str, emote: EmoteKey) -> WorkplaceResponse:
        """본인 말풍선에 감정 이모지를 잠시 띄운다."""
        rows, my_row = self._find_rows(email, access_token)
        state = {"emote": emote, "emote_at": datetime.now(timezone.utc).isoformat()}
        return self._save_and_build(rows, my_row, access_token, state)

    def interact(
        self, email: str, access_token: str, interaction: InteractionKey, target_member_id: str
    ) -> WorkplaceResponse:
        """접속해 있는 다른 팀원에게 말을 걸거나 투닥거린다."""
        rows, my_row = self._find_rows(email, access_token)
        target = next((row for row in rows if row["member_id"] == target_member_id), None)
        if target is None or target is my_row or not self._is_online(target):
            raise TargetUnavailableError("지금 접속해 있는 다른 팀원에게만 할 수 있습니다.")
        state = {
            "interaction": interaction,
            "interaction_with": target_member_id,
            "interaction_at": datetime.now(timezone.utc).isoformat(),
        }
        return self._save_and_build(rows, my_row, access_token, state)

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
        for room, (member_id, _, character, room_name) in enumerate(MEMBERS):
            row = rows_by_id.get(member_id)
            if row is None:
                continue
            is_online = self._is_online(row)
            location = self._get_location(row, rows) if is_online else "office"
            is_free = location == "free"
            is_interacting = is_online and row["interaction"] and self._is_recent(row["interaction_at"], EFFECT_WINDOW)
            members.append(
                WorkplaceMember(
                    member_id=member_id,
                    agent_name=row["agent_name"] or self._get_email_id(row["email"]),
                    character=character,
                    role=row["role"],
                    room_name=room_name,
                    room=room,
                    presence=self._get_presence(row) if is_online else "offline",
                    location=location,
                    position_x=row["position_x"] if is_free else None,
                    position_y=row["position_y"] if is_free else None,
                    emote=row["emote"] if is_online and self._is_recent(row["emote_at"], EFFECT_WINDOW) else None,
                    interaction=MemberInteraction(
                        interaction=row["interaction"], target_member_id=row["interaction_with"]
                    )
                    if is_interacting
                    else None,
                )
            )
        return WorkplaceResponse(
            workplace_name=WORKPLACE_NAME,
            my_member_id=my_row["member_id"],
            members=members,
        )

    @staticmethod
    def _get_email_id(email: str) -> str:
        """이름을 직접 정하기 전까지 쓰는 아이디. 이메일의 @ 뒤부터 .com 앞까지다."""
        return email.split("@")[-1].removesuffix(".com")

    def _get_location(self, row: dict, rows: list[dict]) -> LocationKey:
        """실제로 있는 곳. 앉아 있던 의자의 주인이 돌아왔으면 보조 의자로, 거기도 찼으면 자기 사무실로 비켜난다."""
        location = row["location"]
        if not location.startswith("host_"):
            return location
        owner = self._find_owner(location, rows)
        if owner is None or not self._is_in_office(owner):
            return location
        guest_seat = location.replace("host_", "guest_")
        is_taken = any(other["location"] == guest_seat and self._is_online(other) for other in rows)
        return "office" if is_taken else guest_seat

    @staticmethod
    def _find_owner(location: str, rows: list[dict]) -> dict | None:
        """host_N의 N은 방 번호 + 1이다."""
        owner_id = MEMBERS[int(location[-1]) - 1][0]
        return next((row for row in rows if row["member_id"] == owner_id), None)

    def _is_in_office(self, row: dict) -> bool:
        return self._is_online(row) and row["location"] == "office"

    def _is_online(self, row: dict) -> bool:
        return self._is_recent(row["last_seen_at"], ONLINE_WINDOW)

    @staticmethod
    def _is_recent(value: str | None, window: timedelta) -> bool:
        return value is not None and datetime.now(timezone.utc) - datetime.fromisoformat(value) < window

    @staticmethod
    def _get_presence(row: dict) -> PresenceKey:
        if row["is_away"]:
            return "away"
        return "meeting" if row["location"] == "meeting" else "online"
