try:
    from spokes.launcher.office.adapter.inbound.api.v1.schema.office_schema import AgentMember
    from spokes.launcher.office.use_cases.interactors.office_interactor import OfficeService
except ImportError:
    from backend.spokes.launcher.office.adapter.inbound.api.v1.schema.office_schema import (
        AgentMember,
    )
    from backend.spokes.launcher.office.use_cases.interactors.office_interactor import OfficeService

from ..ports.input.orchestrator_use_case import OrchestratorUseCase


class OrchestratorInteractor(OrchestratorUseCase):

    def __init__(self):
        self.office_service = OfficeService()

    def find_agents(self, agent_ids: list[str]) -> list[AgentMember]:
        return [agent for agent in self.office_service.get_office().agents if agent.agent_id in agent_ids]
