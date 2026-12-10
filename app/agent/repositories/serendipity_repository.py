import json

from repositories.base_repository import BaseRepository


_SELECT = """
    SELECT sm.*, e.name AS match_name, e.role_title AS match_role_title,
           e.department AS match_department, e.avatar_initials AS match_avatar_initials
    FROM serendipity_matches sm
    JOIN employees e ON e.id = sm.match_employee_id
"""


class SerendipityRepository(BaseRepository):
    def get_for_week(self, employee_id: int, week_key: str) -> dict | None:
        return self.fetch_one(
            _SELECT + " WHERE sm.employee_id = ? AND sm.week_key = ?",
            (employee_id, week_key),
        )

    def get_by_id(self, match_id: int) -> dict | None:
        return self.fetch_one(_SELECT + " WHERE sm.id = ?", (match_id,))

    def create(
        self, employee_id: int, match_employee_id: int, week_key: str,
        score_percent: int, why: list[str], icebreakers: list[str],
    ) -> dict:
        self.execute(
            """
            INSERT INTO serendipity_matches
                (employee_id, match_employee_id, week_key, score_percent, why, icebreakers)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (employee_id, match_employee_id, week_key, score_percent, json.dumps(why), json.dumps(icebreakers)),
        )
        return self.get_for_week(employee_id, week_key)

    def recent_match_ids(self, employee_id: int, limit_weeks: int = 6) -> set[int]:
        rows = self.fetch_all(
            "SELECT match_employee_id FROM serendipity_matches WHERE employee_id = ? "
            "ORDER BY created_at DESC LIMIT ?",
            (employee_id, limit_weeks),
        )
        return {r["match_employee_id"] for r in rows}

    def set_status(self, match_id: int, status: str) -> dict | None:
        self.execute("UPDATE serendipity_matches SET status = ? WHERE id = ?", (status, match_id))
        return self.get_by_id(match_id)
