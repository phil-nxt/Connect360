from tools._compat import tool

from repositories.employee_repository import EmployeeRepository
from services.activity import log_activity
from services.matching import explain_signals, find_matches

_employees = EmployeeRepository()


@tool
def find_employee_matches(employee_id: int, limit: int = 5) -> dict:
    """Find colleagues who are a strong match for the given employee as mentors, peers, or SMEs.

    Uses a deterministic weighted scoring formula (skill complementarity, shared interests,
    learning-goal alignment, mentoring-preference fit, collaboration relevance). Returns
    structured match data with a numeric score and the ranked reasons behind it — the score
    itself must never be recalculated or altered when narrating results to the employee.

    Args:
        employee_id: the id of the employee requesting matches.
        limit: maximum number of matches to return.
    """
    matches = find_matches(employee_id, limit=limit)
    result = {
        "matches": [
            {
                "employee_id": m["employee"]["id"],
                "name": m["employee"]["name"],
                "role_title": m["employee"]["role_title"],
                "department": m["employee"]["department"],
                "location": m["employee"]["location"],
                "work_mode": m["employee"]["work_mode"],
                "skills_offer": m["employee"]["skills_offer"],
                "interests": m["employee"]["interests"],
                "shared_interests": m["shared_interests"],
                "is_mentor": bool((m["employee"].get("mentoring") or {}).get("is_mentor")),
                "is_mentee": bool((m["employee"].get("mentoring") or {}).get("is_mentee")),
                "score_percent": m["score_percent"],
                "why": explain_signals(m["signals"]),
            }
            for m in matches
        ]
    }
    log_activity(employee_id, "find_employee_matches", f"limit={limit}", f"{len(matches)} matches")
    return result
