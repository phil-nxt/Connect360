from repositories.embedding_repository import EmbeddingRepository
from repositories.employee_repository import EmployeeRepository
from services import embeddings as embedding_service
from services.scoring import weighted_match_score

_employees = EmployeeRepository()
_embeddings = EmbeddingRepository()


def _ensure_embedding(profile: dict) -> None:
    """Lazily backfill an embedding the first time it's needed — covers seeded demo employees
    who never went through onboarding, as well as freshly onboarded ones whose embedding write
    failed (e.g. Bedrock was briefly unreachable)."""
    if not _embeddings.get(profile["id"]):
        embedding_service.upsert_employee_embedding(profile["id"], profile)


def find_matches(employee_id: int, limit: int = 10, weights: dict | None = None) -> list[dict]:
    seeker = _employees.full_profile(employee_id)
    if not seeker:
        return []
    _ensure_embedding(seeker)
    candidates = _employees.discoverable_candidates(employee_id)
    candidate_profiles = [p for p in (_employees.full_profile(c["id"]) for c in candidates) if p]
    for candidate in candidate_profiles:
        _ensure_embedding(candidate)
    semantic_scores = embedding_service.semantic_similarity_scores(
        employee_id, [c["id"] for c in candidate_profiles]
    )
    results = []
    for candidate in candidate_profiles:
        match = weighted_match_score(seeker, candidate, weights, semantic_similarity=semantic_scores.get(candidate["id"], 0.0))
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
        "semantic_similarity": "shared interests the AI noticed in your profiles",
    }
    ranked = sorted(signals.items(), key=lambda kv: kv[1], reverse=True)
    return [labels[k] for k, v in ranked if v > 0][:3]
