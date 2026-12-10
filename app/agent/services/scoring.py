"""Deterministic, explainable match scoring. The LLM never computes or edits these numbers —
it only narrates the `signals` this module already produced."""

DEFAULT_WEIGHTS = {
    "skill_complementarity": 0.25,
    "shared_interests": 0.15,
    "learning_goal_alignment": 0.20,
    "mentoring_preference_alignment": 0.15,
    "collaboration_relevance": 0.10,
    "semantic_similarity": 0.15,
}


def _overlap_ratio(a: list[str], b: list[str]) -> float:
    a_set, b_set = {s.lower() for s in a}, {s.lower() for s in b}
    if not a_set or not b_set:
        return 0.0
    return len(a_set & b_set) / len(a_set | b_set)


def skill_complementarity(seeker_goals: list[str], candidate_offers: list[str]) -> float:
    """How well a candidate's offered skills satisfy the seeker's learning goals/develop-skills."""
    goals = {g.lower() for g in seeker_goals}
    offers = {o.lower() for o in candidate_offers}
    if not goals or not offers:
        return 0.0
    matched = sum(1 for g in goals if any(g in o or o in g for o in offers))
    return min(1.0, matched / len(goals))


def shared_interests(seeker_interests: list[str], candidate_interests: list[str]) -> float:
    return _overlap_ratio(seeker_interests, candidate_interests)


def learning_goal_alignment(seeker_goals: list[str], candidate_offers: list[str]) -> float:
    return skill_complementarity(seeker_goals, candidate_offers)


def mentoring_preference_alignment(seeker_prefs: dict | None, candidate_prefs: dict | None) -> float:
    if not seeker_prefs or not candidate_prefs:
        return 0.3
    seeker_wants_mentor = bool(seeker_prefs.get("is_mentee"))
    candidate_is_mentor = bool(candidate_prefs.get("is_mentor"))
    if seeker_wants_mentor and candidate_is_mentor:
        mode_match = 1.0 if seeker_prefs.get("preferred_mode") in (candidate_prefs.get("preferred_mode"), "either") else 0.6
        return mode_match
    return 0.4


def collaboration_relevance(seeker_department: str, candidate_department: str) -> float:
    return 0.8 if seeker_department != candidate_department else 0.5


def weighted_match_score(
    seeker: dict,
    candidate: dict,
    weights: dict[str, float] | None = None,
    semantic_similarity: float = 0.0,
) -> dict:
    """`semantic_similarity` (0..1) is computed upstream by services/embeddings.py from each
    profile's Bedrock embedding — it arrives here as a plain float, same as every other signal,
    so it's weighted and explained exactly like the rest. The LLM never sees or adjusts it."""
    weights = weights or DEFAULT_WEIGHTS
    signals = {
        "skill_complementarity": skill_complementarity(
            seeker.get("learning_goals", []) + seeker.get("skills_develop", []),
            candidate.get("skills_offer", []),
        ),
        "shared_interests": shared_interests(seeker.get("interests", []), candidate.get("interests", [])),
        "learning_goal_alignment": learning_goal_alignment(
            seeker.get("learning_goals", []), candidate.get("skills_offer", [])
        ),
        "mentoring_preference_alignment": mentoring_preference_alignment(
            seeker.get("mentoring"), candidate.get("mentoring")
        ),
        "collaboration_relevance": collaboration_relevance(
            seeker.get("department", ""), candidate.get("department", "")
        ),
        "semantic_similarity": semantic_similarity,
    }
    score = sum(signals[k] * weights.get(k, 0.0) for k in signals)
    return {
        "score_percent": round(score * 100),
        "signals": signals,
        "weights": weights,
    }
