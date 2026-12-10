from backend import deps  # noqa: F401

from fastapi import APIRouter, HTTPException

from tools.engagement_insights import get_engagement_insights, get_personal_engagement_insights

router = APIRouter(prefix="/api", tags=["insights"])


@router.get("/insights")
def insights(employee_id: int):
    summary = get_engagement_insights(employee_id)
    if summary is None:
        raise HTTPException(status_code=403, detail="aggregate insights are restricted to managers and admins")
    return summary


@router.get("/insights/me")
def my_insights(employee_id: int):
    summary = get_personal_engagement_insights(employee_id)
    if summary is None:
        raise HTTPException(status_code=404, detail="employee not found")
    return summary
