from abc import ABC, abstractmethod

try:
    from spokes.launcher.office.model.office_response import AgentMember
except ImportError:
    from backend.spokes.launcher.office.model.office_response import AgentMember


class OrchestratorUseCase(ABC):

    @abstractmethod
    def find_agents(self, agent_ids: list[str]) -> list[AgentMember]:
        """요청을 맡을 에이전트들의 정보를 돌려준다."""
