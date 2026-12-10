from database.db import connection
from repositories.base_repository import BaseRepository, rows_to_dicts


class EmployeeRepository(BaseRepository):
    def get_by_id(self, employee_id: int) -> dict | None:
        return self.fetch_one("SELECT * FROM employees WHERE id = ?", (employee_id,))

    def get_by_email(self, email: str) -> dict | None:
        return self.fetch_one("SELECT * FROM employees WHERE lower(email) = lower(?)", (email.strip(),))

    def list_all(self) -> list[dict]:
        return self.fetch_all("SELECT * FROM employees ORDER BY name")

    def search(self, query: str = "", location: str = "All", role_type: str = "All") -> list[dict]:
        sql = "SELECT * FROM employees WHERE 1=1"
        params: list = []
        if location and location != "All":
            sql += " AND location = ?"
            params.append(location)
        if query:
            sql += " AND (name LIKE ? OR role_title LIKE ? OR department LIKE ?)"
            like = f"%{query}%"
            params.extend([like, like, like])
        rows = self.fetch_all(sql + " ORDER BY name", tuple(params))
        if role_type and role_type != "All":
            filtered = []
            for row in rows:
                prefs = self.get_mentoring_preferences(row["id"])
                is_mentor = bool(prefs and prefs["is_mentor"])
                if role_type == "Mentor" and is_mentor:
                    filtered.append(row)
                elif role_type == "Peer" and not is_mentor:
                    filtered.append(row)
                elif role_type == "SME" and row.get("department") and "Engineering" in row.get("department", ""):
                    filtered.append(row)
            return filtered
        return rows

    def get_skills(self, employee_id: int, skill_type: str | None = None) -> list[str]:
        if skill_type:
            rows = self.fetch_all(
                "SELECT skill FROM employee_skills WHERE employee_id = ? AND skill_type = ?",
                (employee_id, skill_type),
            )
        else:
            rows = self.fetch_all("SELECT skill FROM employee_skills WHERE employee_id = ?", (employee_id,))
        return [r["skill"] for r in rows]

    def get_interests(self, employee_id: int) -> list[str]:
        rows = self.fetch_all("SELECT interest FROM employee_interests WHERE employee_id = ?", (employee_id,))
        return [r["interest"] for r in rows]

    def get_learning_goals(self, employee_id: int) -> list[str]:
        rows = self.fetch_all(
            "SELECT goal FROM learning_goals WHERE employee_id = ? ORDER BY created_at DESC", (employee_id,)
        )
        return [r["goal"] for r in rows]

    def get_mentoring_preferences(self, employee_id: int) -> dict | None:
        return self.fetch_one("SELECT * FROM mentoring_preferences WHERE employee_id = ?", (employee_id,))

    def set_mentoring_preferences(
        self, employee_id: int, is_mentor: bool, is_mentee: bool, preferred_mode: str
    ) -> None:
        self.execute(
            """
            INSERT INTO mentoring_preferences (employee_id, is_mentor, is_mentee, preferred_mode)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(employee_id) DO UPDATE SET
                is_mentor = excluded.is_mentor,
                is_mentee = excluded.is_mentee,
                preferred_mode = excluded.preferred_mode
            """,
            (employee_id, int(is_mentor), int(is_mentee), preferred_mode),
        )

    def create_signup(self, name: str, email: str) -> int:
        """Minimal placeholder row for a brand-new @dentsu.com/@merkle.com login — the
        onboarding questionnaire fills in the rest and flips onboarding_completed to 1."""
        initials = "".join(p[0] for p in name.split()[:2]).upper() or "NJ"
        return self.execute(
            """
            INSERT INTO employees (name, email, role_title, department, location, work_mode,
                                    avatar_initials, onboarding_completed)
            VALUES (?, ?, 'New joiner', 'Unassigned', 'Unassigned', 'Hybrid', ?, 0)
            """,
            (name, email, initials),
        )

    def get_privacy_settings(self, employee_id: int) -> dict | None:
        row = self.fetch_one("SELECT * FROM privacy_settings WHERE employee_id = ?", (employee_id,))
        if row is None:
            self.execute(
                "INSERT INTO privacy_settings (employee_id) VALUES (?)", (employee_id,)
            )
            row = self.fetch_one("SELECT * FROM privacy_settings WHERE employee_id = ?", (employee_id,))
        return row

    def update_privacy_settings(self, employee_id: int, **fields) -> None:
        self.get_privacy_settings(employee_id)
        columns = ", ".join(f"{k} = ?" for k in fields)
        params = tuple(fields.values()) + (employee_id,)
        self.execute(
            f"UPDATE privacy_settings SET {columns}, updated_at = datetime('now') WHERE employee_id = ?",
            params,
        )

    def update_profile(self, employee_id: int, **fields) -> None:
        if not fields:
            return
        columns = ", ".join(f"{k} = ?" for k in fields)
        params = tuple(fields.values()) + (employee_id,)
        self.execute(f"UPDATE employees SET {columns} WHERE id = ?", params)

    def set_skills(self, employee_id: int, skills: list[str], skill_type: str) -> None:
        with connection() as conn:
            conn.execute(
                "DELETE FROM employee_skills WHERE employee_id = ? AND skill_type = ?",
                (employee_id, skill_type),
            )
            conn.executemany(
                "INSERT OR IGNORE INTO employee_skills (employee_id, skill, skill_type) VALUES (?, ?, ?)",
                [(employee_id, s.strip(), skill_type) for s in skills if s.strip()],
            )

    def set_interests(self, employee_id: int, interests: list[str]) -> None:
        with connection() as conn:
            conn.execute("DELETE FROM employee_interests WHERE employee_id = ?", (employee_id,))
            conn.executemany(
                "INSERT OR IGNORE INTO employee_interests (employee_id, interest) VALUES (?, ?)",
                [(employee_id, i.strip()) for i in interests if i.strip()],
            )

    def full_profile(self, employee_id: int) -> dict | None:
        employee = self.get_by_id(employee_id)
        if not employee:
            return None
        employee = dict(employee)
        employee["skills_offer"] = self.get_skills(employee_id, "offer")
        employee["skills_develop"] = self.get_skills(employee_id, "develop")
        employee["interests"] = self.get_interests(employee_id)
        employee["learning_goals"] = self.get_learning_goals(employee_id)
        employee["mentoring"] = self.get_mentoring_preferences(employee_id)
        return employee

    def directory(self) -> list[dict]:
        """Lightweight profile for every employee, used by the login screen so account
        selection can be made by role (mentor/mentee) and interests, not just a name."""
        employees = self.list_all()
        result = []
        for employee in employees:
            row = dict(employee)
            row["interests"] = self.get_interests(row["id"])
            row["mentoring"] = self.get_mentoring_preferences(row["id"])
            result.append(row)
        return result

    def full_profile_by_email(self, email: str) -> dict | None:
        row = self.get_by_email(email)
        if not row:
            return None
        return self.full_profile(row["id"])

    def discoverable_candidates(self, exclude_employee_id: int) -> list[dict]:
        rows = self.fetch_all(
            """
            SELECT e.* FROM employees e
            JOIN privacy_settings p ON p.employee_id = e.id
            WHERE e.id != ? AND p.discoverable = 1
            """,
            (exclude_employee_id,),
        )
        return rows
