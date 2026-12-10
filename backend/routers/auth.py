from backend import deps  # noqa: F401

import re

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from repositories.employee_repository import EmployeeRepository

router = APIRouter(prefix="/api/auth", tags=["auth"])
_employees = EmployeeRepository()

_ALLOWED_DOMAIN = re.compile(r"^[^\s@]+@(dentsu|merkle)\.com$", re.IGNORECASE)


class LoginBody(BaseModel):
    email: str


@router.post("/login")
def login(body: LoginBody):
    email = body.email.strip()
    if not _ALLOWED_DOMAIN.match(email):
        raise HTTPException(status_code=400, detail="Use your @dentsu.com or @merkle.com email address.")
    employee = _employees.full_profile_by_email(email)
    if not employee:
        raise HTTPException(status_code=404, detail="No Connect360 account found for that email.")
    return employee
