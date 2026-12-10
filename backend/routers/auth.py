from backend import deps  # noqa: F401

import re

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from repositories.employee_repository import EmployeeRepository
from services.activity import log_activity

router = APIRouter(prefix="/api/auth", tags=["auth"])
_employees = EmployeeRepository()

_ALLOWED_DOMAIN = re.compile(r"^[^\s@]+@(dentsu|merkle)\.com$", re.IGNORECASE)


class LoginBody(BaseModel):
    email: str


def _name_from_email(email: str) -> str:
    local = email.split("@")[0]
    return " ".join(part.capitalize() for part in re.split(r"[._\-]+", local) if part) or "New Joiner"


@router.post("/login")
def login(body: LoginBody):
    """Logs in an existing Connect360 account by email, or — for any @dentsu.com/@merkle.com
    address with no existing account — creates a minimal placeholder employee and returns it
    with onboarding_completed=0, so the frontend routes straight into the onboarding flow."""
    email = body.email.strip()
    if not _ALLOWED_DOMAIN.match(email):
        raise HTTPException(status_code=400, detail="Use your @dentsu.com or @merkle.com email address.")

    existing = _employees.full_profile_by_email(email)
    if existing:
        return existing

    new_id = _employees.create_signup(_name_from_email(email), email)
    log_activity(new_id, "signup", email, "new account created, pending onboarding")
    return _employees.full_profile(new_id)
