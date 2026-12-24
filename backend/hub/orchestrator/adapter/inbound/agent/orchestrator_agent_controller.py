try:
    from spokes.launcher.office.adapter.inbound.api.v1.schema.office_schema import AgentMember
except ImportError:
    from backend.spokes.launcher.office.adapter.inbound.api.v1.schema.office_schema import (
        AgentMember,
    )

from ....use_cases.interactors.orchestrator_interactor import OrchestratorInteractor
from ....use_cases.ports.input.orchestrator_use_case import OrchestratorUseCase
from .orchestrator_intent_keywords import OrchestratorIntentKeywords


def find_agents_for_message(message: str) -> list[AgentMember]:
    """요청 문장의 뜻을 담당 에이전트로 바꿔 유스케이스에 넘긴다."""
    use_case: OrchestratorUseCase = OrchestratorInteractor()
    return use_case.find_agents(OrchestratorIntentKeywords().find_agent_ids(message))
