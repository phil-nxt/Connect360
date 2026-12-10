"""The 'Serendipity Engine' — pushes one weekly cross-network match to each employee instead
of waiting for them to open Swipe to Connect. Reuses the same deterministic scoring as regular
matching (services/matching.py); the only new idea is *when* it's surfaced: proactively, once
a week, rather than on demand."""

import json
from datetime import date

from repositories.serendipity_repository import SerendipityRepository
from services.matching import explain_signals, find_matches

_serendipity = SerendipityRepository()


def current_week_key() -> str:
    iso = date.today().isocalendar()
    return f"{iso.year}-W{iso.week:02d}"


def _icebreakers(seeker: dict, candidate: dict, shared_interests: list[str]) -> list[str]:
    qs = []
    if shared_interests:
        qs.append(f"You both care about {shared_interests[0]} — what got you into it?")
    candidate_offers = candidate.get("skills_offer") or []
    if candidate_offers:
        qs.append(f"Ask them about {candidate_offers[0]} — it's on their 'can help with' list.")
    seeker_goals = seeker.get("skills_develop") or []
    if seeker_goals:
        qs.append(f"Mention you're trying to grow in {seeker_goals[0]} — they might have a tip or a pointer.")
    if not qs:
        qs.append("Ask what they're working on this week that they're most excited about.")
    return qs[:3]


def get_or_create_weekly_match(employee_id: int, week_key: str | None = None) -> dict | None:
    week_key = week_key or current_week_key()
    existing = _serendipity.get_for_week(employee_id, week_key)
    if existing:
        return _serialize(existing)

    exclude = _serendipity.recent_match_ids(employee_id)
    ranked = find_matches(employee_id, limit=25)
    candidates = [r for r in ranked if r["employee"]["id"] not in exclude]
    pick = (candidates or ranked or [None])[0]
    if not pick:
        return None

    row = _serendipity.create(
        employee_id=employee_id,
        match_employee_id=pick["employee"]["id"],
        week_key=week_key,
        score_percent=pick["score_percent"],
        why=explain_signals(pick["signals"]),
        icebreakers=_icebreakers({}, pick["employee"], pick["shared_interests"]),
    )
    return _serialize(row)


def respond_to_match(match_id: int, status: str) -> dict | None:
    row = _serendipity.set_status(match_id, status)
    return _serialize(row) if row else None


def _serialize(row: dict) -> dict:
    return {
        **row,
        "why": json.loads(row["why"]),
        "icebreakers": json.loads(row["icebreakers"]),
    }
