from typing import Annotated

from fastapi import APIRouter, Body
from pydantic import StringConstraints

try:
    from spokes.launcher.office.adapter.inbound.api.v1.schema.office_schema import AgentMember
except ImportError:
    from backend.spokes.launcher.office.adapter.inbound.api.v1.schema.office_schema import (
        AgentMember,
    )

from ..agent.orchestrator_agent_controller import find_agents_for_message

router = APIRouter(prefix="/admin")

MessageText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


@router.post("/orchestrator")
def find_agents(message: Annotated[MessageText, Body(embed=True)]) -> list[AgentMember]:
    return find_agents_for_message(message)
