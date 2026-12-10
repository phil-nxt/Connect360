from tools._compat import tool

from services.activity import log_activity
from services.analytics import engagement_summary, personal_engagement_summary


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


@tool
def get_personal_engagement_insights(employee_id: int) -> dict | None:
    """Return one employee's own engagement activity (connections, mentoring, communities,
    contributions, quiz participation, XP) alongside an anonymous department-wide average for
    context. Available to every employee, not just managers/admins — it never names or ranks
    a specific colleague, only compares the employee to their own department's average.
    """
    summary = personal_engagement_summary(employee_id)
    log_activity(employee_id, "get_personal_engagement_insights", "", "personal summary generated")
    return summary
