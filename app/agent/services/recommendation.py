from repositories.community_repository import CommunityRepository
from repositories.employee_repository import EmployeeRepository
from repositories.mission_repository import MissionRepository
from services.matching import explain_signals, find_matches

_employees = EmployeeRepository()
_communities = CommunityRepository()
_missions = MissionRepository()


def _interest_overlap(employee_interests: list[str], text: str) -> int:
    text = text.lower()
    return sum(1 for interest in employee_interests if interest.lower() in text)


def recommend_mentors(employee_id: int, limit: int = 3) -> list[dict]:
    matches = find_matches(employee_id, limit=limit)
    return [
        {
            "type": "mentor",
            "title": f"Mentor match: {m['employee']['name']}",
            "target": m["employee"],
            "score_percent": m["score_percent"],
            "why": explain_signals(m["signals"]),
        }
        for m in matches
    ]


def recommend_communities(employee_id: int, limit: int = 3) -> list[dict]:
    employee = _employees.full_profile(employee_id)
    joined_ids = {c["id"] for c in _communities.communities_for(employee_id)}
    candidates = []
    for community in _communities.list_all():
        if community["id"] in joined_ids:
            continue
        score = _interest_overlap(employee.get("interests", []), f"{community['name']} {community['description']} {community['category']}")
        candidates.append((score, community))
    candidates.sort(key=lambda c: c[0], reverse=True)
    return [
        {
            "type": "community",
            "title": f"Join: {c['name']}",
            "target": c,
            "score_percent": min(100, 60 + score * 15),
            "why": [f"Matches your interest in {c['category']}"] if score else ["Open to all colleagues"],
        }
        for score, c in candidates[:limit]
    ]


def recommend_missions(employee_id: int, limit: int = 3) -> list[dict]:
    employee = _employees.full_profile(employee_id)
    joined_ids = {m["id"] for m in _missions.missions_for(employee_id)}
    candidates = []
    for mission in _missions.list_all(status="open"):
        if mission["id"] in joined_ids:
            continue
        score = _interest_overlap(employee.get("interests", []), f"{mission['title']} {mission['description']} {mission['category']}")
        candidates.append((score, mission))
    candidates.sort(key=lambda c: c[0], reverse=True)
    return [
        {
            "type": "mission",
            "title": f"Mission: {m['title']}",
            "target": m,
            "score_percent": min(100, 55 + score * 15),
            "why": [f"Aligned with your interest in {m['category']}"] if score else ["Open collaborative mission"],
        }
        for score, m in candidates[:limit]
    ]


def recommend_opportunities(employee_id: int) -> dict[str, list[dict]]:
    return {
        "mentors": recommend_mentors(employee_id),
        "communities": recommend_communities(employee_id),
        "missions": recommend_missions(employee_id),
    }
