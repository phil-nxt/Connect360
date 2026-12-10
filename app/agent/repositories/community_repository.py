from repositories.base_repository import BaseRepository


class CommunityRepository(BaseRepository):
    def list_all(self) -> list[dict]:
        return self.fetch_all(
            """
            SELECT c.*, (SELECT COUNT(*) FROM community_members m WHERE m.community_id = c.id) AS member_count
            FROM communities c ORDER BY c.name
            """
        )

    def get_by_id(self, community_id: int) -> dict | None:
        return self.fetch_one("SELECT * FROM communities WHERE id = ?", (community_id,))

    def create(self, name: str, description: str, category: str, created_by: int) -> int:
        return self.execute(
            "INSERT INTO communities (name, description, category, created_by) VALUES (?, ?, ?, ?)",
            (name, description, category, created_by),
        )

    def join(self, community_id: int, employee_id: int) -> None:
        self.execute(
            "INSERT OR IGNORE INTO community_members (community_id, employee_id) VALUES (?, ?)",
            (community_id, employee_id),
        )

    def leave(self, community_id: int, employee_id: int) -> None:
        self.execute(
            "DELETE FROM community_members WHERE community_id = ? AND employee_id = ?",
            (community_id, employee_id),
        )

    def is_member(self, community_id: int, employee_id: int) -> bool:
        row = self.fetch_one(
            "SELECT 1 AS present FROM community_members WHERE community_id = ? AND employee_id = ?",
            (community_id, employee_id),
        )
        return row is not None

    def communities_for(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            """
            SELECT c.* FROM communities c
            JOIN community_members m ON m.community_id = c.id
            WHERE m.employee_id = ?
            ORDER BY c.name
            """,
            (employee_id,),
        )

    def member_count(self, community_id: int) -> int:
        row = self.fetch_one(
            "SELECT COUNT(*) AS n FROM community_members WHERE community_id = ?", (community_id,)
        )
        return row["n"] if row else 0

    def members_preview(self, community_id: int, limit: int = 4) -> list[dict]:
        return self.fetch_all(
            """
            SELECT e.id, e.name, e.avatar_initials FROM community_members m
            JOIN employees e ON e.id = m.employee_id
            WHERE m.community_id = ? ORDER BY m.employee_id LIMIT ?
            """,
            (community_id, limit),
        )
