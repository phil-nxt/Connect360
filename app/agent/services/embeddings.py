"""Embedding generation + cosine similarity for semantic matching. Used as one additional
*signal* inside the deterministic weighted score (services/scoring.py) — never as the score
itself, so match percentages stay explainable and the LLM still never computes a score.

Bedrock is only used here to generate a vector from profile text; if it's unreachable (no
creds, no network) everything degrades gracefully to a 0.0 signal rather than erroring, same
fallback philosophy as backend/routers/narrate.py.
"""

import array
import json
import math
from functools import lru_cache

from repositories.embedding_repository import EmbeddingRepository

EMBED_MODEL_ID = "amazon.titan-embed-text-v2:0"

_embeddings = EmbeddingRepository()


@lru_cache
def _client():
    import boto3

    return boto3.client("bedrock-runtime")


def _pack(floats: list[float]) -> bytes:
    return array.array("f", floats).tobytes()


def _unpack(blob: bytes) -> list[float]:
    return array.array("f", blob).tolist()


def profile_text(full_profile: dict) -> str:
    parts = [
        f"{full_profile.get('role_title', '')} in {full_profile.get('department', '')}.",
        f"Offers: {', '.join(full_profile.get('skills_offer', []))}." if full_profile.get("skills_offer") else "",
        f"Wants to learn: {', '.join(full_profile.get('skills_develop', []))}." if full_profile.get("skills_develop") else "",
        f"Interests: {', '.join(full_profile.get('interests', []))}." if full_profile.get("interests") else "",
        full_profile.get("bio") or "",
    ]
    return " ".join(p for p in parts if p).strip()


def embed_text(text: str) -> list[float] | None:
    if not text.strip():
        return None
    try:
        resp = _client().invoke_model(
            modelId=EMBED_MODEL_ID,
            body=json.dumps({"inputText": text[:8000]}),
        )
        body = json.loads(resp["body"].read())
        return body.get("embedding")
    except Exception:
        return None


def upsert_employee_embedding(employee_id: int, full_profile: dict) -> bool:
    """Recompute and store an employee's embedding. Returns False (no-op) if Bedrock is
    unreachable — callers should treat that as non-fatal."""
    text = profile_text(full_profile)
    vector = embed_text(text)
    if vector is None:
        return False
    _embeddings.upsert(employee_id, EMBED_MODEL_ID, _pack(vector), text)
    return True


def _cosine(a: list[float], b: list[float]) -> float:
    if len(a) != len(b) or not a:
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


def semantic_similarity_scores(seeker_id: int, candidate_ids: list[int]) -> dict[int, float]:
    """Cosine similarity between the seeker's stored embedding and each candidate's, normalized
    from [-1, 1] to [0, 1]. Missing embeddings (never onboarded/computed) score 0.0 — they simply
    don't get a semantic boost, the other deterministic signals still apply."""
    seeker_row = _embeddings.get(seeker_id)
    if not seeker_row:
        return {cid: 0.0 for cid in candidate_ids}
    seeker_vec = _unpack(seeker_row["embedding"])
    rows = _embeddings.all_for(candidate_ids)
    scores = {}
    for cid in candidate_ids:
        row = rows.get(cid)
        if not row:
            scores[cid] = 0.0
            continue
        cos = _cosine(seeker_vec, _unpack(row["embedding"]))
        scores[cid] = max(0.0, (cos + 1) / 2)
    return scores
