"""Deterministic achievement-eligibility rules. Each rule is a pure Python check against
persisted state — the LLM is never involved in deciding whether a stamp or XP amount is earned."""

from repositories.community_repository import CommunityRepository
from repositories.connection_repository import ConnectionRepository
from repositories.employee_repository import EmployeeRepository
from repositories.gamification_repository import GamificationRepository
from repositories.mission_repository import MissionRepository

_employees = EmployeeRepository()
_connections = ConnectionRepository()
_communities = CommunityRepository()
_missions = MissionRepository()
_gamification = GamificationRepository()


def _connected_employees(employee_id: int) -> list[dict]:
    rows = _connections.connections_for(employee_id)
    other_ids = [r["employee_b_id"] if r["employee_a_id"] == employee_id else r["employee_a_id"] for r in rows]
    return [_employees.get_by_id(i) for i in other_ids if _employees.get_by_id(i)]


def _validated_contribution_count(employee_id: int) -> int:
    row = _gamification.fetch_one(
        "SELECT COUNT(*) AS n FROM mission_contributions WHERE employee_id = ? AND status = 'validated'",
        (employee_id,),
    )
    return row["n"] if row else 0


def _mentoring_session_count(employee_id: int) -> int:
    sessions = _connections.mentoring_sessions_for(employee_id)
    return len(sessions)


def _quiz_correct_count(employee_id: int) -> int:
    row = _gamification.fetch_one(
        "SELECT COUNT(*) AS n FROM quiz_attempts WHERE employee_id = ? AND is_correct = 1", (employee_id,)
    )
    return row["n"] if row else 0


def _checkin_count(employee_id: int) -> int:
    return len(_gamification.checkins_for(employee_id))


def _created_mission_or_community_count(employee_id: int) -> int:
    missions = _gamification.fetch_one(
        "SELECT COUNT(*) AS n FROM missions WHERE created_by = ?", (employee_id,)
    )
    communities = _gamification.fetch_one(
        "SELECT COUNT(*) AS n FROM communities WHERE created_by = ?", (employee_id,)
    )
    return (missions["n"] if missions else 0) + (communities["n"] if communities else 0)


ACHIEVEMENT_RULES = {
    "first_hello": lambda eid: _connections.connection_count(eid) >= 1,
    "bridge_builder": lambda eid: any(
        c["department"] != _employees.get_by_id(eid)["department"] for c in _connected_employees(eid)
    ),
    "knowledge_spark": lambda eid: _validated_contribution_count(eid) >= 1,
    "growth_guide": lambda eid: _mentoring_session_count(eid) >= 1,
    "tribe_spirit": lambda eid: len(_communities.communities_for(eid)) >= 1,
    "office_energy": lambda eid: any(c["work_mode"] == "Office" for c in [_employees.get_by_id(eid)] if c)
    and _checkin_count(eid) >= 1,
    "brave_voice": lambda eid: _quiz_correct_count(eid) >= 1,
    "curious_mind": lambda eid: _quiz_correct_count(eid) >= 1,
    "good_neighbour": lambda eid: _connections.connection_count(eid) >= 2,
    "first_90_days": lambda eid: _checkin_count(eid) >= 1,
    "hybrid_connector": lambda eid: any(
        c["work_mode"] != _employees.get_by_id(eid)["work_mode"] for c in _connected_employees(eid)
    ),
    "opportunity_maker": lambda eid: _created_mission_or_community_count(eid) >= 1,
}


def evaluate_and_award_achievements(employee_id: int) -> list[str]:
    newly_earned = []
    for code, rule in ACHIEVEMENT_RULES.items():
        try:
            if rule(employee_id) and _gamification.award_achievement(employee_id, code):
                newly_earned.append(code)
        except Exception:
            continue
    return newly_earned


def passport_summary(employee_id: int) -> dict:
    earned = _gamification.earned_achievements(employee_id)
    all_achievements = _gamification.all_achievements()
    earned_codes = {a["code"] for a in earned}
    return {
        "xp": _gamification.total_xp(employee_id),
        "earned": earned,
        "locked": [a for a in all_achievements if a["code"] not in earned_codes],
    }
