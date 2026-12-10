from tools._compat import tool

from repositories.connection_repository import ConnectionRepository
from repositories.knowledge_repository import KnowledgeRepository
from services.activity import log_activity
from services.matching import explain_signals, find_matches

_connections = ConnectionRepository()
_knowledge = KnowledgeRepository()

CONVERSATION_STARTERS = [
    "What challenge is your team exploring right now, and where could another perspective help?",
    "What's one thing you wish you'd known when you joined this team?",
    "What's a skill you're actively trying to grow this quarter?",
]


@tool
def recommend_mentors_and_smes(employee_id: int, limit: int = 3) -> dict:
    """Recommend mentors and subject-matter experts for an employee's stated learning goals,
    using the same deterministic match score as general employee matching.

    Args:
        employee_id: the employee seeking mentoring or SME support.
        limit: max number of recommendations.
    """
    matches = find_matches(employee_id, limit=limit)
    return {
        "recommendations": [
            {
                "employee_id": m["employee"]["id"],
                "name": m["employee"]["name"],
                "role_title": m["employee"]["role_title"],
                "score_percent": m["score_percent"],
                "why": explain_signals(m["signals"]),
                "mentoring_preference": m["employee"].get("mentoring"),
            }
            for m in matches
        ]
    }


@tool
def request_connection(requester_id: int, recipient_id: int, reason: str, note: str = "") -> dict:
    """Send an opt-in connection request from one employee to another. The connection only
    becomes active once the recipient explicitly accepts it.

    Args:
        requester_id: employee sending the request.
        recipient_id: employee receiving the request.
        reason: short reason, e.g. "Mentoring / learning exchange".
        note: optional personal note.
    """
    request_id = _connections.create_request(requester_id, recipient_id, reason, note)
    log_activity(requester_id, "request_connection", f"recipient_id={recipient_id}", f"request_id={request_id}")
    return {"request_id": request_id, "status": "pending"}


@tool
def request_mentoring_session(mentor_id: int, mentee_id: int, mode: str, topic: str) -> dict:
    """Request a mentoring or knowledge-exchange session, virtual or in-person.

    Args:
        mentor_id: the mentor's employee id.
        mentee_id: the mentee's employee id.
        mode: "virtual" or "in_person".
        topic: what the session should focus on.
    """
    session_id = _connections.request_mentoring_session(mentor_id, mentee_id, mode, topic)
    log_activity(mentee_id, "request_mentoring_session", f"mentor_id={mentor_id}", f"session_id={session_id}")
    return {"session_id": session_id, "status": "requested"}


@tool
def get_conversation_starters() -> dict:
    """Return suggested open-ended conversation starters for networking or mentoring sessions."""
    return {"starters": CONVERSATION_STARTERS}


@tool
def ask_dgs(question: str) -> dict:
    """Answer an employee's question using only the approved internal knowledge base
    (hybrid/remote work, onboarding, leave, expenses, benefits, learning, processes).

    Never invents policy. If no approved source matches, returns an escalation message
    pointing to the appropriate policy owner instead of a fabricated answer. Every answer
    includes its source and, when available, effective date.

    Args:
        question: the employee's natural-language question.
    """
    matches = _knowledge.search(question)
    if not matches:
        return {
            "answer_found": False,
            "message": "No approved knowledge source matches this question. Please contact the relevant policy owner (People/HR, Learning & Development, or Finance) directly.",
            "sources": [],
        }
    return {
        "answer_found": True,
        "documents": [
            {
                "title": m["title"],
                "content": m["content"],
                "source": m["source_name"],
                "owner": m["source_owner"],
                "effective_date": m["effective_date"],
                "url": m["source_url"],
            }
            for m in matches
        ],
    }
