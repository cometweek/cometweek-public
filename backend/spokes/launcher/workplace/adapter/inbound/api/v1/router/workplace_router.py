from collections.abc import Callable
from typing import Annotated, TypeVar

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile

try:
    from shared.auth.adapter.inbound.api.v1.router.auth_router import require_user
    from shared.auth.adapter.inbound.api.v1.schema.auth_schema import SignedInUser
except ImportError:
    from backend.shared.auth.adapter.inbound.api.v1.router.auth_router import require_user
    from backend.shared.auth.adapter.inbound.api.v1.schema.auth_schema import SignedInUser

from ..schema.workplace_request_schema import (
    AgentNameRequest,
    CharacterRequest,
    ChatFileContent,
    ChatRequest,
    EmoteRequest,
    HeartbeatRequest,
    InteractionRequest,
    InteractionStopRequest,
    LeaveRequest,
    LocationRequest,
    RoleRequest,
)
from ..schema.workplace_response_schema import ChatResponse, LeaveResponse, WorkplaceResponse
from .....outbound.repositories.supabase_workplace_repository import (
    WorkplaceConfigError,
    WorkplaceStorageError,
)
from ......use_cases.interactors.workplace_interactor import (
    ChatFileNotFoundError,
    NotTeamMemberError,
    SeatTakenError,
    TargetUnavailableError,
    WorkplaceService,
)

router = APIRouter(prefix="/workplace")

ResponseModel = TypeVar("ResponseModel")
CurrentUser = Annotated[SignedInUser, Depends(require_user)]

MAX_CHAT_FILE_BYTES = 10 * 1024 * 1024


@router.post("/heartbeat")
def send_heartbeat(data: HeartbeatRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: WorkplaceService().heartbeat(user.email, user.access_token, data.is_away))


@router.post("/leave")
def leave(data: LeaveRequest, user: CurrentUser) -> LeaveResponse:
    return _respond(lambda: WorkplaceService().leave(user.email, user.access_token, data.is_logout))


@router.post("/location")
def change_location(data: LocationRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: (
        WorkplaceService().move(user.email, user.access_token, data.location, data.position_x, data.position_y)
    ))


@router.post("/role")
def change_role(data: RoleRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: WorkplaceService().change_role(user.email, user.access_token, data.role))


@router.post("/character")
def change_character(data: CharacterRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: WorkplaceService().change_character(user.email, user.access_token, data.character))


@router.post("/agent-name")
def change_agent_name(data: AgentNameRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: WorkplaceService().change_agent_name(user.email, user.access_token, data.agent_name))


@router.post("/emote")
def show_emote(data: EmoteRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: WorkplaceService().show_emote(user.email, user.access_token, data.emote))


@router.post("/interaction")
def interact(data: InteractionRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: (
        WorkplaceService().interact(
            user.email, user.access_token, data.interaction, data.target_member_id, data.interaction_text
        )
    ))


@router.post("/interaction/stop")
def stop_interaction(data: InteractionStopRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: WorkplaceService().stop_interaction(user.email, user.access_token, data.target_member_id))


@router.get("/chat")
def get_chat(user: CurrentUser) -> ChatResponse:
    return _respond(lambda: WorkplaceService().get_chat(user.email, user.access_token))


@router.post("/chat")
def send_chat(data: ChatRequest, user: CurrentUser) -> ChatResponse:
    return _respond(lambda: WorkplaceService().send_chat(user.email, user.access_token, data.content))


@router.post("/chat/file")
def send_chat_file(
    user: CurrentUser,
    file: Annotated[UploadFile, File()],
    content: Annotated[ChatFileContent, Form()] = "",
) -> ChatResponse:
    if not file.size:
        raise HTTPException(status_code=400, detail="빈 파일은 보낼 수 없습니다.")
    if file.size > MAX_CHAT_FILE_BYTES:
        raise HTTPException(status_code=413, detail="파일은 10MB 이하만 보낼 수 있습니다.")
    return _respond(lambda: (
        WorkplaceService().send_chat_file(
            user.email, user.access_token, content, file.filename or "", file.file.read()
        )
    ))


@router.get("/chat/{message_id}/file")
def download_chat_file(message_id: int, user: CurrentUser) -> Response:
    file_bytes = _respond(lambda: WorkplaceService().get_chat_file(user.email, user.access_token, message_id))
    # 올린 파일을 브라우저가 바로 열어 실행하지 않고 항상 내려받게 한다.
    return Response(
        content=file_bytes,
        media_type="application/octet-stream",
        headers={"Content-Disposition": "attachment", "X-Content-Type-Options": "nosniff"},
    )


def _respond(call_service: Callable[[], ResponseModel]) -> ResponseModel:
    """서비스 예외를 HTTP 오류로 바꾼다."""
    try:
        return call_service()
    except NotTeamMemberError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    except ChatFileNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except (SeatTakenError, TargetUnavailableError) as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except WorkplaceConfigError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except WorkplaceStorageError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
