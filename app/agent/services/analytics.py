from repositories.analytics_repository import AnalyticsRepository
from repositories.employee_repository import EmployeeRepository

_analytics = AnalyticsRepository()
_employees = EmployeeRepository()


def personal_engagement_summary(employee_id: int) -> dict | None:
    """This employee's own activity, with an anonymous department-average for context —
    never a comparison to a named colleague, never a ranking."""
    employee = _employees.get_by_id(employee_id)
    if not employee:
        return None
    mine = _analytics.personal_summary(employee_id)
    dept_avg = _analytics.department_average(employee["department"])
    return {
        "department": employee["department"],
        "mine": mine,
        "department_average": dept_avg,
    }


def engagement_summary(employee_id: int) -> dict | None:
    """Aggregate, company-wide engagement analytics — gated to managers/admins only. Returns
    None if the employee doesn't exist or isn't authorized, so callers can turn that into a
    404/403 instead of silently handing out aggregate data to anyone who asks."""
    employee = _employees.get_by_id(employee_id)
    if not employee or employee["user_role"] not in ("manager", "admin"):
        return None
    return {
        "active_employees": _analytics.active_employee_count(),
        "meaningful_connections": _analytics.meaningful_connections_count(),
        "cross_team_connections": _analytics.cross_team_connections_count(),
        "mentoring_participation": _analytics.mentoring_participation_count(),
        "community_participation": _analytics.community_participation_count(),
        "mission_completion_rate": round(_analytics.mission_completion_rate() * 100),
        "knowledge_contributions": _analytics.knowledge_contributions_count(),
        "recognition_activity": _analytics.recognition_activity_count(),
        "learning_participation": _analytics.learning_participation_count(),
        "participation_by_work_mode": _analytics.participation_rate_by_work_mode(),
        "contribution_mix": _analytics.contribution_mix(),
        "department_breakdown": _analytics.department_breakdown(),
        "location_breakdown": _analytics.location_breakdown(),
    }
