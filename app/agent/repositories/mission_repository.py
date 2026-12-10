from repositories.base_repository import BaseRepository


class MissionRepository(BaseRepository):
    def list_all(self, status: str | None = None) -> list[dict]:
        if status:
            return self.fetch_all("SELECT * FROM missions WHERE status = ? ORDER BY created_at DESC", (status,))
        return self.fetch_all("SELECT * FROM missions ORDER BY created_at DESC")

    def get_by_id(self, mission_id: int) -> dict | None:
        return self.fetch_one("SELECT * FROM missions WHERE id = ?", (mission_id,))

    def create(
        self,
        title: str,
        description: str,
        category: str,
        duration_days: int,
        difficulty: str,
        points_available: int,
        completion_criteria: str,
        created_by: int,
    ) -> int:
        return self.execute(
            """
            INSERT INTO missions
                (title, description, category, duration_days, difficulty, points_available, completion_criteria, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (title, description, category, duration_days, difficulty, points_available, completion_criteria, created_by),
        )

    def join(self, mission_id: int, employee_id: int, role: str = "contributor") -> None:
        self.execute(
            "INSERT OR IGNORE INTO mission_members (mission_id, employee_id, role) VALUES (?, ?, ?)",
            (mission_id, employee_id, role),
        )

    def is_member(self, mission_id: int, employee_id: int) -> bool:
        row = self.fetch_one(
            "SELECT 1 AS present FROM mission_members WHERE mission_id = ? AND employee_id = ?",
            (mission_id, employee_id),
        )
        return row is not None

    def members(self, mission_id: int) -> list[dict]:
        return self.fetch_all(
            """
            SELECT mm.*, e.name, e.location, e.work_mode FROM mission_members mm
            JOIN employees e ON e.id = mm.employee_id
            WHERE mm.mission_id = ?
            """,
            (mission_id,),
        )

    def missions_for(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            """
            SELECT m.* FROM missions m
            JOIN mission_members mm ON mm.mission_id = m.id
            WHERE mm.employee_id = ?
            ORDER BY m.created_at DESC
            """,
            (employee_id,),
        )

    def submit_contribution(self, mission_id: int, employee_id: int, title: str, description: str) -> int:
        return self.execute(
            """
            INSERT INTO mission_contributions (mission_id, employee_id, title, description)
            VALUES (?, ?, ?, ?)
            """,
            (mission_id, employee_id, title, description),
        )

    def contributions_for_mission(self, mission_id: int) -> list[dict]:
        return self.fetch_all(
            "SELECT * FROM mission_contributions WHERE mission_id = ? ORDER BY created_at DESC", (mission_id,)
        )

    def pending_contributions(self) -> list[dict]:
        return self.fetch_all(
            """
            SELECT mc.*, e.name AS employee_name, m.title AS mission_title
            FROM mission_contributions mc
            JOIN employees e ON e.id = mc.employee_id
            JOIN missions m ON m.id = mc.mission_id
            WHERE mc.status = 'pending'
            ORDER BY mc.created_at
            """
        )

    def validate_contribution(self, contribution_id: int, validated_by: int, points_awarded: int) -> None:
        self.execute(
            """
            UPDATE mission_contributions
            SET status = 'validated', validated_by = ?, points_awarded = ?, validated_at = datetime('now')
            WHERE id = ?
            """,
            (validated_by, points_awarded, contribution_id),
        )

    def mission_progress(self, mission_id: int) -> float:
        mission = self.get_by_id(mission_id)
        if not mission:
            return 0.0
        validated = self.fetch_one(
            "SELECT COUNT(*) AS n FROM mission_contributions WHERE mission_id = ? AND status = 'validated'",
            (mission_id,),
        )
        target = max(len(self.members(mission_id)), 1)
        return min(1.0, (validated["n"] if validated else 0) / target)
