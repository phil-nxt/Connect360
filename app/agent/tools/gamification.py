from tools._compat import tool

from repositories.gamification_repository import GamificationRepository
from repositories.mission_repository import MissionRepository
from services.activity import log_activity
from services.gamification import evaluate_and_award_achievements, passport_summary

_gamification = GamificationRepository()
_missions = MissionRepository()


@tool
def validate_mission_contribution(contribution_id: int, validated_by_employee_id: int) -> dict:
    """Validate a submitted mission contribution and award its fixed, mission-defined XP amount.

    XP is never a value the caller supplies — it is always the mission's own `points_available`,
    and a contribution can only be validated and paid out once (duplicate-safe). Also re-evaluates
    stamp/achievement eligibility for the contributor after XP is recorded.

    Args:
        contribution_id: the mission_contributions row id to validate.
        validated_by_employee_id: the id of the peer or manager validating the contribution.
    """
    contribution = _gamification.fetch_one(
        "SELECT * FROM mission_contributions WHERE id = ?", (contribution_id,)
    )
    if not contribution:
        return {"error": "contribution not found"}
    if contribution["status"] == "validated":
        return {"error": "already validated", "contribution_id": contribution_id}

    mission = _missions.get_by_id(contribution["mission_id"])
    points = mission["points_available"] if mission else 10

    _missions.validate_contribution(contribution_id, validated_by_employee_id, points)
    awarded = _gamification.award_points(
        employee_id=contribution["employee_id"],
        points=points,
        reason=f"Validated contribution: {contribution['title']}",
        source_type="mission_contribution",
        source_id=contribution_id,
    )
    newly_earned = evaluate_and_award_achievements(contribution["employee_id"])
    log_activity(
        contribution["employee_id"],
        "validate_mission_contribution",
        f"contribution_id={contribution_id}",
        f"points={points if awarded else 0}, new_stamps={newly_earned}",
    )
    return {
        "contribution_id": contribution_id,
        "points_awarded": points if awarded else 0,
        "duplicate_prevented": not awarded,
        "newly_earned_stamps": newly_earned,
    }


@tool
def get_employee_passport(employee_id: int) -> dict:
    """Return an employee's current Impact XP balance, earned achievement stamps, and locked
    (not-yet-earned) stamps with their completion conditions.

    Args:
        employee_id: the id of the employee.
    """
    summary = passport_summary(employee_id)
    log_activity(employee_id, "get_employee_passport", "", f"xp={summary['xp']}, earned={len(summary['earned'])}")
    return summary


@tool
def refresh_achievement_eligibility(employee_id: int) -> dict:
    """Re-check all achievement rules for an employee against current database state and
    award any newly-eligible stamps. Safe to call repeatedly; already-earned stamps are never
    re-awarded.

    Args:
        employee_id: the id of the employee.
    """
    newly_earned = evaluate_and_award_achievements(employee_id)
    log_activity(employee_id, "refresh_achievement_eligibility", "", f"new_stamps={newly_earned}")
    return {"newly_earned_stamps": newly_earned}
