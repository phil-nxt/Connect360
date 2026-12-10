from backend import deps  # noqa: F401

from fastapi import APIRouter
from pydantic import BaseModel

from repositories.mission_repository import MissionRepository
from tools.community_missions import (
    join_mission,
    list_missions,
    mission_progress,
    submit_mission_contribution,
)
from tools.gamification import validate_mission_contribution

router = APIRouter(prefix="/api", tags=["missions"])
_missions = MissionRepository()


class JoinBody(BaseModel):
    employee_id: int


class ContributionBody(BaseModel):
    employee_id: int
    title: str
    description: str


class ValidateBody(BaseModel):
    validated_by_employee_id: int


@router.get("/missions")
def get_missions(status: str = "open"):
    return list_missions(status=status)["missions"]


@router.post("/missions/{mission_id}/join")
def join(mission_id: int, body: JoinBody):
    return join_mission(body.employee_id, mission_id)


@router.post("/missions/{mission_id}/contributions")
def submit_contribution(mission_id: int, body: ContributionBody):
    return submit_mission_contribution(body.employee_id, mission_id, body.title, body.description)


@router.get("/missions/{mission_id}/progress")
def get_progress(mission_id: int):
    return mission_progress(mission_id)


@router.get("/missions/pending-contributions")
def pending_contributions():
    return _missions.pending_contributions()


@router.post("/contributions/{contribution_id}/validate")
def validate_contribution(contribution_id: int, body: ValidateBody):
    return validate_mission_contribution(contribution_id, body.validated_by_employee_id)
