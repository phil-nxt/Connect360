from tools._compat import tool

from services.activity import log_activity
from services.analytics import engagement_summary


@tool
def get_engagement_insights() -> dict:
    """Return aggregated, privacy-conscious engagement analytics for authorized administrators
    and managers: participation by work mode, contribution mix, department/location breakdowns,
    and activity counts. This is aggregate data only — never individual productivity scores,
    and never a ranking of employees by XP.
    """
    summary = engagement_summary()
    log_activity(None, "get_engagement_insights", "", "aggregate summary generated")
    return summary
