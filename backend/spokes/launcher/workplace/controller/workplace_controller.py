from collections.abc import Callable
from typing import Annotated, TypeVar

from fastapi import APIRouter, Depends, HTTPException

try:
    from shared.auth.controller.auth_controller import require_user
    from shared.auth.model.auth_model import SignedInUser
except ImportError:
    from backend.shared.auth.controller.auth_controller import require_user
    from backend.shared.auth.model.auth_model import SignedInUser

from ..model.workplace_request import (
    AgentNameRequest,
    ChatRequest,
    EmoteRequest,
    HeartbeatRequest,
    InteractionRequest,
    LeaveRequest,
    LocationRequest,
    RoleRequest,
)
from ..model.workplace_response import ChatResponse, LeaveResponse, WorkplaceResponse
from ..repository.workplace_repository import WorkplaceConfigError, WorkplaceStorageError
from ..service.workplace_service import NotTeamMemberError, SeatTakenError, TargetUnavailableError, WorkplaceService

router = APIRouter(prefix="/workplace")

ResponseModel = TypeVar("ResponseModel")
CurrentUser = Annotated[SignedInUser, Depends(require_user)]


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


@router.post("/agent-name")
def change_agent_name(data: AgentNameRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: WorkplaceService().change_agent_name(user.email, user.access_token, data.agent_name))


@router.post("/emote")
def show_emote(data: EmoteRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: WorkplaceService().show_emote(user.email, user.access_token, data.emote))


@router.post("/interaction")
def interact(data: InteractionRequest, user: CurrentUser) -> WorkplaceResponse:
    return _respond(lambda: (
        WorkplaceService().interact(user.email, user.access_token, data.interaction, data.target_member_id)
    ))


@router.get("/chat")
def get_chat(user: CurrentUser) -> ChatResponse:
    return _respond(lambda: WorkplaceService().get_chat(user.email, user.access_token))


@router.post("/chat")
def send_chat(data: ChatRequest, user: CurrentUser) -> ChatResponse:
    return _respond(lambda: WorkplaceService().send_chat(user.email, user.access_token, data.content))


def _respond(call_service: Callable[[], ResponseModel]) -> ResponseModel:
    """서비스 예외를 HTTP 오류로 바꾼다."""
    try:
        return call_service()
    except NotTeamMemberError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    except (SeatTakenError, TargetUnavailableError) as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except WorkplaceConfigError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except WorkplaceStorageError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
