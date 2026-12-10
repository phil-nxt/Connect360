from repositories.analytics_repository import AnalyticsRepository

_analytics = AnalyticsRepository()


def engagement_summary() -> dict:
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
