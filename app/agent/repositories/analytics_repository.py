from repositories.base_repository import BaseRepository


class AnalyticsRepository(BaseRepository):
    def active_employee_count(self) -> int:
        row = self.fetch_one("SELECT COUNT(*) AS n FROM employees")
        return row["n"] if row else 0

    def meaningful_connections_count(self) -> int:
        row = self.fetch_one("SELECT COUNT(*) AS n FROM connections")
        return row["n"] if row else 0

    def cross_team_connections_count(self) -> int:
        row = self.fetch_one(
            """
            SELECT COUNT(*) AS n FROM connections c
            JOIN employees a ON a.id = c.employee_a_id
            JOIN employees b ON b.id = c.employee_b_id
            WHERE a.department != b.department
            """
        )
        return row["n"] if row else 0

    def mentoring_participation_count(self) -> int:
        row = self.fetch_one("SELECT COUNT(DISTINCT mentor_id) + COUNT(DISTINCT mentee_id) AS n FROM mentoring_sessions")
        return row["n"] if row else 0

    def community_participation_count(self) -> int:
        row = self.fetch_one("SELECT COUNT(DISTINCT employee_id) AS n FROM community_members")
        return row["n"] if row else 0

    def mission_completion_rate(self) -> float:
        total = self.fetch_one("SELECT COUNT(*) AS n FROM missions")
        completed = self.fetch_one("SELECT COUNT(*) AS n FROM missions WHERE status = 'completed'")
        total_n = total["n"] if total else 0
        return (completed["n"] / total_n) if total_n else 0.0

    def knowledge_contributions_count(self) -> int:
        row = self.fetch_one("SELECT COUNT(*) AS n FROM mission_contributions WHERE status = 'validated'")
        return row["n"] if row else 0

    def recognition_activity_count(self) -> int:
        row = self.fetch_one("SELECT COUNT(*) AS n FROM points_transactions")
        return row["n"] if row else 0

    def learning_participation_count(self) -> int:
        row = self.fetch_one("SELECT COUNT(DISTINCT employee_id) AS n FROM quiz_attempts")
        return row["n"] if row else 0

    def participation_rate_by_work_mode(self) -> dict[str, float]:
        results: dict[str, float] = {}
        for mode in ("Remote", "Office", "Hybrid"):
            total = self.fetch_one("SELECT COUNT(*) AS n FROM employees WHERE work_mode = ?", (mode,))
            total_n = total["n"] if total else 0
            if total_n == 0:
                results[mode] = 0.0
                continue
            participating = self.fetch_one(
                """
                SELECT COUNT(DISTINCT e.id) AS n FROM employees e
                WHERE e.work_mode = ? AND (
                    EXISTS (SELECT 1 FROM connections c WHERE c.employee_a_id = e.id OR c.employee_b_id = e.id)
                    OR EXISTS (SELECT 1 FROM community_members m WHERE m.employee_id = e.id)
                    OR EXISTS (SELECT 1 FROM mission_contributions mc WHERE mc.employee_id = e.id AND mc.status = 'validated')
                )
                """,
                (mode,),
            )
            results[mode] = round((participating["n"] if participating else 0) / total_n, 2)
        return results

    def contribution_mix(self) -> dict[str, int]:
        mentoring = self.fetch_one("SELECT COUNT(*) AS n FROM mentoring_sessions")
        networking = self.fetch_one("SELECT COUNT(*) AS n FROM connections")
        communities = self.fetch_one("SELECT COUNT(DISTINCT community_id) AS n FROM community_members")
        missions = self.fetch_one("SELECT COUNT(*) AS n FROM mission_contributions WHERE status = 'validated'")
        return {
            "Mentoring": mentoring["n"] if mentoring else 0,
            "Networking": networking["n"] if networking else 0,
            "Communities": communities["n"] if communities else 0,
            "Missions": missions["n"] if missions else 0,
        }

    def department_breakdown(self) -> list[dict]:
        return self.fetch_all(
            """
            SELECT department, COUNT(*) AS employee_count
            FROM employees GROUP BY department ORDER BY department
            """
        )

    def location_breakdown(self) -> list[dict]:
        return self.fetch_all(
            """
            SELECT location, COUNT(*) AS employee_count
            FROM employees GROUP BY location ORDER BY location
            """
        )
