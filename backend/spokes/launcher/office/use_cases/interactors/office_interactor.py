from ...adapter.inbound.api.v1.schema.office_schema import (
    AgentMember,
    AgentWorkspace,
    OfficeResponse,
)

OFFICE_NAME = "Tweek Office"

STATUS_LABELS = {
    "working": "작업 중",
    "meeting": "회의 중",
    "reviewing": "검토 중",
    "break": "휴식 중",
}

MAIL_WORKSPACE = AgentWorkspace(label="메일 관리", path="/admin/mail")
SAJU_WORKSPACE = AgentWorkspace(label="사주 관리", path="/admin/saju")
GAME_DEV_WORKSPACE = AgentWorkspace(label="게임개발실", path="/admin/game-dev")

# 목록 순서가 화면 아래 구성원 박스 순서다. seat은 사무실 책상 번호, 마지막 칸은 책상 위 역할 아이콘.
# 역할을 채우면 상태도 함께 바꾼다.
AGENTS = [
    ("agent_04", "나비", "cat", "메일 관리자", "break", 3, MAIL_WORKSPACE, "mail"),
    ("agent_02", "보리", "bear", "사주 관리자", "break", 1, SAJU_WORKSPACE, "saju"),
    ("agent_05", "여울", "fox", "개발자", "break", 4, GAME_DEV_WORKSPACE, "dev"),
    ("agent_01", "도토리", "squirrel", "오케스트레이터", "break", 0, None, None),
    ("agent_06", "펭", "penguin", "Zero Trust", "break", 5, None, None),
    ("agent_03", "토비", "rabbit", "", "break", 2, None, None),
    ("agent_07", "부엉", "owl", "", "break", 6, None, None),
]


class OfficeService:

    def __init__(self):
        pass

    def get_office(self) -> OfficeResponse:
        agents = [
            AgentMember(
                agent_id=agent_id,
                name=name,
                animal=animal,
                role=role,
                status=status,
                status_label=STATUS_LABELS[status],
                seat=seat,
                workspace=workspace,
                role_icon=role_icon,
            )
            for agent_id, name, animal, role, status, seat, workspace, role_icon in AGENTS
        ]
        return OfficeResponse(office_name=OFFICE_NAME, agents=agents)
