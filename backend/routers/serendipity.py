from backend import deps  # noqa: F401

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from services.activity import log_activity
from services.serendipity import get_or_create_weekly_match, respond_to_match

router = APIRouter(prefix="/api/employees", tags=["serendipity"])


@router.get("/{employee_id}/serendipity-match")
def weekly_match(employee_id: int):
    match = get_or_create_weekly_match(employee_id)
    if not match:
        return {"match": None}
    return {"match": match}


class RespondBody(BaseModel):
    status: str


@router.post("/serendipity-match/{match_id}/respond")
def respond(match_id: int, body: RespondBody):
    if body.status not in ("accepted", "snoozed", "skipped"):
        raise HTTPException(400, "status must be accepted, snoozed or skipped")
    match = respond_to_match(match_id, body.status)
    if not match:
        raise HTTPException(404, "match not found")
    log_activity(match["employee_id"], "serendipity_match_respond", body.status, f"match {match_id}")
    return {"match": match}
