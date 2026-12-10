from tools._compat import tool

from services.activity import log_activity
from services.recommendation import recommend_opportunities

@tool
def recommend_opportunities_for_employee(employee_id: int) -> dict:
    """Recommend personalized opportunities for an employee: mentors, communities to join,
    and shared missions to join, ranked by relevance to their interests and goals.

    Args:
        employee_id: the id of the employee to generate recommendations for.
    """
    opportunities = recommend_opportunities(employee_id)
    log_activity(
        employee_id,
        "recommend_opportunities_for_employee",
        "opportunity radar scan",
        f"{sum(len(v) for v in opportunities.values())} opportunities",
    )
    return opportunities
