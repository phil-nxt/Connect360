from backend import deps  # noqa: F401

from fastapi import APIRouter
from pydantic import BaseModel

from repositories.connection_repository import ConnectionRepository
from tools.growth_knowledge import (
    get_conversation_starters,
    request_connection,
    request_mentoring_session,
)

router = APIRouter(prefix="/api", tags=["connections"])
_connections = ConnectionRepository()


class ConnectionRequestBody(BaseModel):
    requester_id: int
    recipient_id: int
    reason: str
    note: str = ""


class RespondBody(BaseModel):
    accept: bool


class MentoringSessionRespondBody(BaseModel):
    status: str  # 'confirmed' or 'cancelled'


class MentoringSessionBody(BaseModel):
    mentor_id: int
    mentee_id: int
    mode: str
    topic: str


@router.post("/connections/request")
def send_connection_request(body: ConnectionRequestBody):
    return request_connection(body.requester_id, body.recipient_id, body.reason, body.note)


@router.post("/connections/requests/{request_id}/respond")
def respond_to_request(request_id: int, body: RespondBody):
    _connections.respond_to_request(request_id, body.accept)
    return {"request_id": request_id, "status": "accepted" if body.accept else "declined"}


@router.get("/employees/{employee_id}/connections/requests")
def list_requests(employee_id: int, direction: str = "incoming"):
    if direction == "sent":
        return _connections.sent_requests(employee_id)
    return _connections.requests_for_detailed(employee_id)


@router.get("/employees/{employee_id}/connections")
def list_connections(employee_id: int):
    return {
        "connections": _connections.connections_for(employee_id),
        "count": _connections.connection_count(employee_id),
    }


@router.post("/mentoring-sessions")
def create_mentoring_session(body: MentoringSessionBody):
    return request_mentoring_session(body.mentor_id, body.mentee_id, body.mode, body.topic)


@router.get("/employees/{employee_id}/mentoring-sessions")
def list_mentoring_sessions(employee_id: int):
    return _connections.mentoring_sessions_for_detailed(employee_id)


@router.post("/mentoring-sessions/{session_id}/respond")
def respond_to_mentoring_session(session_id: int, body: MentoringSessionRespondBody):
    if body.status not in ("confirmed", "cancelled"):
        return {"error": "status must be 'confirmed' or 'cancelled'"}
    _connections.respond_to_mentoring_session(session_id, body.status)
    return {"session_id": session_id, "status": body.status}


@router.get("/conversation-starters")
def conversation_starters():
    return get_conversation_starters()
