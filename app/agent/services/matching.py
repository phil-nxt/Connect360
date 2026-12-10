from repositories.employee_repository import EmployeeRepository
from services.scoring import weighted_match_score

_employees = EmployeeRepository()


def find_matches(employee_id: int, limit: int = 10, weights: dict | None = None) -> list[dict]:
    seeker = _employees.full_profile(employee_id)
    if not seeker:
        return []
    candidates = _employees.discoverable_candidates(employee_id)
    results = []
    for candidate_row in candidates:
        candidate = _employees.full_profile(candidate_row["id"])
        if not candidate:
            continue
        match = weighted_match_score(seeker, candidate, weights)
        seeker_interests = {i.lower(): i for i in seeker.get("interests", [])}
        candidate_interests = {i.lower() for i in candidate.get("interests", [])}
        shared = [seeker_interests[k] for k in seeker_interests.keys() & candidate_interests]
        results.append(
            {
                "employee": candidate,
                "score_percent": match["score_percent"],
                "signals": match["signals"],
                "weights": match["weights"],
                "shared_interests": shared,
            }
        )
    results.sort(key=lambda r: r["score_percent"], reverse=True)
    return results[:limit]


def explain_signals(signals: dict) -> list[str]:
    labels = {
        "skill_complementarity": "complementary skills",
        "shared_interests": "shared interests",
        "learning_goal_alignment": "learning goal alignment",
        "mentoring_preference_alignment": "mentoring preference fit",
        "collaboration_relevance": "cross-team collaboration value",
    }
    ranked = sorted(signals.items(), key=lambda kv: kv[1], reverse=True)
    return [labels[k] for k, v in ranked if v > 0][:3]
