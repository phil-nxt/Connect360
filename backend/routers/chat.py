from backend import deps  # noqa: F401

import json
import os

import httpx
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from tools.growth_knowledge import ask_dgs

router = APIRouter(prefix="/api", tags=["chat"])

# The Strands orchestrator agent (app/agent/main.py) exposed locally by `agentcore dev` —
# same agent, same 17 tools and system-prompt rules, used elsewhere via `agentcore invoke`.
AGENT_URL = os.getenv("CONNECT360_AGENT_URL", "http://127.0.0.1:8091/invocations")
SESSION_HEADER = "X-Amzn-Bedrock-AgentCore-Runtime-Session-Id"

FALLBACK_TEXT = (
    "I couldn't reach the Connect360 assistant just now. Please try again in a moment, or "
    "for anything urgent reach out to People/HR, Learning & Development, or Finance directly."
)

# One line of context per nav page so the agent knows what the employee is looking at
# without the employee having to explain it — mirrors nav.ts's page titles.
PAGE_CONTEXT = {
    "home": "the Home dashboard (connections, Impact XP, communities, recommendations)",
    "people": "Swipe to Connect (discovering colleagues and sending connection requests)",
    "requests": "the Requests Inbox (pending connection and mentoring-session requests)",
    "opportunities": "Opportunity Radar & Career Growth (recommended mentors, communities, missions)",
    "missions": "Shared Missions (joining missions and submitting contributions for Impact XP)",
    "clubs": "Hobby Clubs (communities to join)",
    "passport": "the Stamp Passport (Impact XP and achievement stamps)",
    "play": "Play & Learn (daily quiz questions and stamps)",
    "growth": "Growth & Manager Connect (finding managers/mentors and conversation starters)",
    "knowledge": "Ask DGS (organizational knowledge base Q&A)",
    "insights": "Engagement Insights (aggregate engagement metrics)",
    "profile": "My Profile & Privacy (profile details and privacy settings)",
}


class ChatBody(BaseModel):
    message: str
    session_id: str
    actor_id: str = "default"
    page: str | None = None


def _sse(data: dict) -> str:
    return f"data: {json.dumps(data)}\n\n"


def _compose_prompt(body: ChatBody) -> str:
    bits = [f"the employee's id is {body.actor_id}"]
    page_context = PAGE_CONTEXT.get(body.page or "")
    if page_context:
        bits.append(f"they are currently viewing {page_context}")
    return f"[Context: {'; '.join(bits)} in the Connect360 app.]\n{body.message}"


def _fallback_chunk(message: str) -> str:
    # Last-resort path when the agent runtime is unreachable: at least try the deterministic
    # knowledge search directly so Ask-DGS-shaped questions don't dead-end.
    try:
        result = ask_dgs(message)
    except Exception:
        result = None

    if result and result.get("answer_found"):
        doc = result["documents"][0]
        text = f"{doc['title']}: {doc['content']} (Source: {doc['source']})"
    elif result and result.get("message"):
        text = result["message"]
    else:
        text = FALLBACK_TEXT

    return _sse({"delta": text}) + _sse({"done": True, "source": "fallback"})


async def _stream_agent(body: ChatBody):
    prompt = _compose_prompt(body)
    headers = {SESSION_HEADER: body.session_id}
    payload = {"prompt": prompt, "actorId": body.actor_id}

    sent_any = False
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            async with client.stream("POST", AGENT_URL, json=payload, headers=headers) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    raw = line[len("data:"):].strip()
                    if not raw:
                        continue
                    try:
                        event = json.loads(raw).get("event", {})
                    except json.JSONDecodeError:
                        continue
                    text = event.get("contentBlockDelta", {}).get("delta", {}).get("text")
                    if text:
                        sent_any = True
                        yield _sse({"delta": text})
        yield _sse({"done": True, "source": "agent"})
    except Exception:
        if not sent_any:
            yield _fallback_chunk(body.message)
        else:
            yield _sse({"done": True, "source": "agent"})


@router.post("/chat/stream")
async def chat_stream(body: ChatBody):
    return StreamingResponse(_stream_agent(body), media_type="text/event-stream")
