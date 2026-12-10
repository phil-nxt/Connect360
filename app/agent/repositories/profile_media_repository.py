from repositories.base_repository import BaseRepository

# Personalization weights for the company media feed — tuned by feel, not learned.
# Deterministic and explainable on purpose: Bedrock never touches ranking.
_DEPARTMENT_WEIGHT = 3.0
_ROLE_BAND_WEIGHT = 2.0
_INTEREST_WEIGHT = 1.5
_RECENCY_WEIGHT = 2.0
_RECENCY_HALF_LIFE_HOURS = 24.0


class ProfileMediaRepository(BaseRepository):
    def add_media(
        self, employee_id: int, media_type: str, filename: str, original_name: str | None,
        content_type: str | None, caption: str | None = None,
    ) -> int:
        return self.execute(
            "INSERT INTO employee_media (employee_id, media_type, filename, original_name, content_type, caption) "
            "VALUES (?,?,?,?,?,?)",
            (employee_id, media_type, filename, original_name, content_type, caption),
        )

    def list_media(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            "SELECT id, media_type, filename, original_name, caption, created_at FROM employee_media "
            "WHERE employee_id = ? ORDER BY created_at DESC",
            (employee_id,),
        )

    def get_media(self, media_id: int) -> dict | None:
        return self.fetch_one("SELECT * FROM employee_media WHERE id = ?", (media_id,))

    def delete_media(self, media_id: int) -> None:
        self.execute("DELETE FROM employee_media_likes WHERE media_id = ?", (media_id,))
        self.execute("DELETE FROM employee_media WHERE id = ?", (media_id,))

    def list_all_media(self, limit: int = 60, viewer_employee_id: int | None = None) -> list[dict]:
        """Company-wide feed — every employee's posts, newest first by default. When
        viewer_employee_id is given, re-rank toward posts from the same department/role band
        or shared interests, with a recency boost so the feed still feels alive."""
        rows = self.fetch_all(
            "SELECT em.id, em.employee_id, em.media_type, em.filename, em.original_name, em.caption, "
            "em.created_at, e.name AS employee_name, e.avatar_initials, e.role_title, e.department, "
            "(SELECT COUNT(*) FROM employee_media_likes l WHERE l.media_id = em.id) AS like_count "
            "FROM employee_media em JOIN employees e ON e.id = em.employee_id "
            "ORDER BY em.created_at DESC LIMIT ?",
            (limit * 3 if viewer_employee_id else limit,),
        )

        if viewer_employee_id:
            liked_ids = {
                r["media_id"]
                for r in self.fetch_all(
                    "SELECT media_id FROM employee_media_likes WHERE employee_id = ?",
                    (viewer_employee_id,),
                )
            }
            for row in rows:
                row["liked_by_me"] = row["id"] in liked_ids
            rows = self._personalize(rows, viewer_employee_id)[:limit]
        else:
            for row in rows:
                row["liked_by_me"] = False
            rows = rows[:limit]
        return rows

    def _personalize(self, rows: list[dict], viewer_employee_id: int) -> list[dict]:
        viewer = self.fetch_one(
            "SELECT role_title, department FROM employees WHERE id = ?", (viewer_employee_id,)
        )
        if not viewer:
            return rows
        viewer_interests = {
            r["interest"]
            for r in self.fetch_all(
                "SELECT interest FROM employee_interests WHERE employee_id = ?", (viewer_employee_id,)
            )
        }
        author_ids = {row["employee_id"] for row in rows}
        interests_by_author: dict[int, set[str]] = {aid: set() for aid in author_ids}
        if author_ids and viewer_interests:
            placeholders = ",".join("?" * len(author_ids))
            for r in self.fetch_all(
                f"SELECT employee_id, interest FROM employee_interests WHERE employee_id IN ({placeholders})",
                tuple(author_ids),
            ):
                interests_by_author[r["employee_id"]].add(r["interest"])

        def score(row: dict) -> float:
            s = 0.0
            if row["department"] == viewer["department"]:
                s += _DEPARTMENT_WEIGHT
            if row["role_title"] == viewer["role_title"]:
                s += _ROLE_BAND_WEIGHT
            shared = interests_by_author.get(row["employee_id"], set()) & viewer_interests
            s += len(shared) * _INTEREST_WEIGHT
            age_hours = self._hours_since(row["created_at"])
            s += _RECENCY_WEIGHT * (0.5 ** (age_hours / _RECENCY_HALF_LIFE_HOURS))
            return s

        return sorted(rows, key=score, reverse=True)

    @staticmethod
    def _hours_since(created_at: str) -> float:
        from datetime import datetime, timezone

        try:
            ts = datetime.fromisoformat(created_at.replace(" ", "T")).replace(tzinfo=timezone.utc)
        except ValueError:
            return 9999.0
        return max(0.0, (datetime.now(timezone.utc) - ts).total_seconds() / 3600)

    def toggle_like(self, media_id: int, employee_id: int) -> dict:
        existing = self.fetch_one(
            "SELECT id FROM employee_media_likes WHERE media_id = ? AND employee_id = ?",
            (media_id, employee_id),
        )
        if existing:
            self.execute("DELETE FROM employee_media_likes WHERE id = ?", (existing["id"],))
            liked = False
        else:
            self.execute(
                "INSERT INTO employee_media_likes (media_id, employee_id) VALUES (?, ?)",
                (media_id, employee_id),
            )
            liked = True
        count = self.fetch_one(
            "SELECT COUNT(*) AS n FROM employee_media_likes WHERE media_id = ?", (media_id,)
        )
        return {"liked_by_me": liked, "like_count": count["n"] if count else 0}

    def add_experience(self, employee_id: int, title: str, company: str, start_date: str, end_date: str | None, description: str) -> int:
        return self.execute(
            "INSERT INTO employee_experience (employee_id, title, company, start_date, end_date, description) "
            "VALUES (?,?,?,?,?,?)",
            (employee_id, title, company, start_date, end_date, description),
        )

    def list_experiences(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            "SELECT * FROM employee_experience WHERE employee_id = ? ORDER BY start_date DESC, id DESC",
            (employee_id,),
        )
