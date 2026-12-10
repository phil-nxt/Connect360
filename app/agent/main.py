from functools import lru_cache

from strands import Agent
from strands.agent.conversation_manager.null_conversation_manager import NullConversationManager
from bedrock_agentcore.runtime import BedrockAgentCoreApp
from model.load import load_model
from parse import parse_payload
from memory.session import get_memory_session_manager

from database.db import init_db
from tools.employee_matching import find_employee_matches
from tools.opportunity_recommendation import recommend_opportunities_for_employee
from tools.gamification import (
    validate_mission_contribution,
    get_employee_passport,
    refresh_achievement_eligibility,
)
from tools.community_missions import (
    list_communities,
    join_community,
    list_missions,
    join_mission,
    submit_mission_contribution,
    mission_progress,
)
from tools.growth_knowledge import (
    recommend_mentors_and_smes,
    request_connection,
    request_mentoring_session,
    get_conversation_starters,
    ask_dgs,
)
from tools.engagement_insights import get_engagement_insights

DEFAULT_SYSTEM_PROMPT = """You are the Connect360 orchestrator agent for Dentsu's employee
experience platform — Discover, Connect, Grow.

You help employees discover colleagues, mentors and SMEs, join communities and shared
missions, track their Impact XP and achievement stamps, grow through mentoring, and get
answers to organizational questions via Ask DGS. Administrators and managers can also ask
you for aggregated engagement insights.

Hard rules — never break these:
- All match percentages, XP amounts, and achievement eligibility are computed by tools using
  deterministic Python logic. Never invent, recompute, or adjust a score or point total
  yourself — only narrate the numbers and reasons a tool already returned.
- Connections only become active when a request is accepted; never claim a connection exists
  before that.
- For Ask DGS questions, only state what the ask_dgs tool returns. If it says no source was
  found, tell the employee to contact the named policy owner — never invent a policy.
- Engagement insights are aggregate and must never be used to rank or judge individual
  employees, or to favor office presence over remote participation.
- Keep explanations warm, concise, and specific to the reasons the tools surfaced.
"""

tools = [
    find_employee_matches,
    recommend_opportunities_for_employee,
    validate_mission_contribution,
    get_employee_passport,
    refresh_achievement_eligibility,
    list_communities,
    join_community,
    list_missions,
    join_mission,
    submit_mission_contribution,
    mission_progress,
    recommend_mentors_and_smes,
    request_connection,
    request_mentoring_session,
    get_conversation_starters,
    ask_dgs,
    get_engagement_insights,
]

init_db()

def _make_conversation_manager():
    return NullConversationManager()

@lru_cache(maxsize=128)
def _get_agent(session_id: str, actor_id: str) -> Agent:
    """Given a session_id and actor_id, return or construct the corresponding Strands agent.
    Note: caching helps avoid repeated identity fetches on non-bedrock model loads
    and supports in-memory session management for local dev."""
    return Agent(
        model=load_model(),
        session_manager=get_memory_session_manager(session_id, actor_id),
        conversation_manager=_make_conversation_manager(),
        system_prompt=DEFAULT_SYSTEM_PROMPT,
        tools=tools,
    )

def create_app():
    app = BedrockAgentCoreApp()
    log = app.logger

    @app.entrypoint
    async def invoke(payload, context):
        log.info("Invoking Agent.....")

        session_id = getattr(context, "session_id", None) or "default-session"
        prompt, actor_id = parse_payload(payload)

        log.info(f"Invoking with session_id={session_id} and actor_id={actor_id}")
        agent = _get_agent(session_id, actor_id)

        async for event in agent.stream_async(prompt):
            if not isinstance(event, dict) or "event" not in event:
                continue
            cbs = event["event"].get("contentBlockStart")
            if cbs is not None and not cbs.get("start"):
                continue
            yield event

    return app

app = create_app()
if __name__ == "__main__":
    app.run()
