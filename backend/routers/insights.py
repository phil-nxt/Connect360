from backend import deps  # noqa: F401

from fastapi import APIRouter

from tools.engagement_insights import get_engagement_insights

router = APIRouter(prefix="/api", tags=["insights"])


@router.get("/insights")
def insights():
    return get_engagement_insights()
