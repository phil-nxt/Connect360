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

    def personal_summary(self, employee_id: int) -> dict:
        """This employee's own activity counts — never compared to a named peer, only to an
        anonymous department-wide average (see department_average)."""
        def count(sql: str, params: tuple) -> int:
            row = self.fetch_one(sql, params)
            return row["n"] if row else 0

        return {
            "connections": count(
                "SELECT COUNT(*) AS n FROM connections WHERE employee_a_id = ? OR employee_b_id = ?",
                (employee_id, employee_id),
            ),
            "cross_team_connections": count(
                """
                SELECT COUNT(*) AS n FROM connections c
                JOIN employees a ON a.id = c.employee_a_id
                JOIN employees b ON b.id = c.employee_b_id
                WHERE (c.employee_a_id = ? OR c.employee_b_id = ?) AND a.department != b.department
                """,
                (employee_id, employee_id),
            ),
            "mentoring_sessions": count(
                "SELECT COUNT(*) AS n FROM mentoring_sessions WHERE mentor_id = ? OR mentee_id = ?",
                (employee_id, employee_id),
            ),
            "communities": count(
                "SELECT COUNT(DISTINCT community_id) AS n FROM community_members WHERE employee_id = ?",
                (employee_id,),
            ),
            "validated_contributions": count(
                "SELECT COUNT(*) AS n FROM mission_contributions WHERE employee_id = ? AND status = 'validated'",
                (employee_id,),
            ),
            "quiz_attempts": count("SELECT COUNT(*) AS n FROM quiz_attempts WHERE employee_id = ?", (employee_id,)),
            "quiz_correct": count(
                "SELECT COUNT(*) AS n FROM quiz_attempts WHERE employee_id = ? AND is_correct = 1", (employee_id,)
            ),
            "checkins": count("SELECT COUNT(*) AS n FROM weekly_checkins WHERE employee_id = ?", (employee_id,)),
            "xp": count(
                "SELECT COALESCE(SUM(points), 0) AS n FROM points_transactions WHERE employee_id = ?", (employee_id,)
            ),
        }

    def department_average(self, department: str) -> dict:
        """Anonymous, department-wide averages — context for an employee's own numbers without
        ever naming or ranking a specific colleague."""
        headcount = self.fetch_one("SELECT COUNT(*) AS n FROM employees WHERE department = ?", (department,))
        n = headcount["n"] if headcount and headcount["n"] else 1
        connections = self.fetch_one(
            """
            SELECT COUNT(*) AS n FROM connections c
            JOIN employees e ON e.id = c.employee_a_id OR e.id = c.employee_b_id
            WHERE e.department = ?
            """,
            (department,),
        )
        xp = self.fetch_one(
            """
            SELECT COALESCE(SUM(pt.points), 0) AS n FROM points_transactions pt
            JOIN employees e ON e.id = pt.employee_id WHERE e.department = ?
            """,
            (department,),
        )
        return {
            "avg_connections": round((connections["n"] if connections else 0) / n, 1),
            "avg_xp": round((xp["n"] if xp else 0) / n, 1),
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
