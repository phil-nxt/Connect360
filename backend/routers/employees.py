from backend import deps  # noqa: F401  (sets up sys.path to app/agent before the imports below)

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from repositories.employee_repository import EmployeeRepository
from tools.employee_matching import find_employee_matches
from tools.gamification import get_employee_passport, refresh_achievement_eligibility
from tools.opportunity_recommendation import recommend_opportunities_for_employee

router = APIRouter(prefix="/api/employees", tags=["employees"])
_employees = EmployeeRepository()


class PrivacyUpdate(BaseModel):
    discoverable: bool | None = None
    show_location: bool | None = None
    show_skills: bool | None = None
    show_in_directory: bool | None = None


class ProfileUpdate(BaseModel):
    skills_offer: list[str] | None = None
    skills_develop: list[str] | None = None
    interests: list[str] | None = None


@router.get("")
def list_employees():
    return _employees.list_all()


@router.get("/directory")
def employee_directory(requested_by: int):
    """Full roster with interests and mentoring prefs — restricted to HRBP/Admin accounts
    so only they can see everyone's basic details; everyone else only sees their own."""
    requester = _employees.get_by_id(requested_by)
    if not requester or requester["user_role"] != "admin":
        raise HTTPException(status_code=403, detail="Only HRBP/Admin accounts can view the full directory.")
    return _employees.directory()


@router.get("/{employee_id}")
def get_employee(employee_id: int):
    employee = _employees.full_profile(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="employee not found")
    return employee


@router.get("/{employee_id}/privacy")
def get_privacy(employee_id: int):
    return _employees.get_privacy_settings(employee_id)


@router.put("/{employee_id}/privacy")
def update_privacy(employee_id: int, body: PrivacyUpdate):
    fields = {k: v for k, v in body.model_dump().items() if v is not None}
    if fields:
        _employees.update_privacy_settings(employee_id, **fields)
    return _employees.get_privacy_settings(employee_id)


@router.put("/{employee_id}/profile")
def update_profile(employee_id: int, body: ProfileUpdate):
    if body.skills_offer is not None:
        _employees.set_skills(employee_id, body.skills_offer, "offer")
    if body.skills_develop is not None:
        _employees.set_skills(employee_id, body.skills_develop, "develop")
    if body.interests is not None:
        _employees.set_interests(employee_id, body.interests)
    return _employees.full_profile(employee_id)


@router.get("/{employee_id}/matches")
def get_matches(employee_id: int, limit: int = 5):
    return find_employee_matches(employee_id, limit=limit)


@router.get("/{employee_id}/opportunities")
def get_opportunities(employee_id: int):
    return recommend_opportunities_for_employee(employee_id)


@router.get("/{employee_id}/passport")
def get_passport(employee_id: int):
    return get_employee_passport(employee_id)


@router.post("/{employee_id}/achievements/refresh")
def refresh_achievements(employee_id: int):
    return refresh_achievement_eligibility(employee_id)
