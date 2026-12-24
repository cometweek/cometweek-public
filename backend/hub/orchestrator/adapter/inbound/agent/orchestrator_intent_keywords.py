class OrchestratorIntentKeywords:

    def __init__(self):
        # 담당 에이전트마다 요청 문장에서 찾을 말. 영어는 소문자로 적는다.
        self.keywords_by_agent = {
            "agent_04": ("메일", "mail", "주소록", "편지", "답장"),
            "agent_02": ("사주", "운세", "팔자", "궁합"),
            "agent_05": ("게임", "game", "개발", "코드", "버그"),
        }

    def find_agent_ids(self, message: str) -> list[str]:
        """문장에 들어 있는 말로 담당 에이전트를 찾는다. 여러 명일 수도, 없을 수도 있다."""
        text = message.lower()
        return [
            agent_id
            for agent_id, keywords in self.keywords_by_agent.items()
            if any(keyword in text for keyword in keywords)
        ]
