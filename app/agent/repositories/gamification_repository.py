import json

from database.db import connection
from repositories.base_repository import BaseRepository


class GamificationRepository(BaseRepository):
    def award_points(self, employee_id: int, points: int, reason: str, source_type: str, source_id: int | None) -> bool:
        """Returns False if these points were already awarded for this source (duplicate-prevention)."""
        existing = self.fetch_one(
            "SELECT 1 AS present FROM points_transactions WHERE employee_id = ? AND source_type = ? AND source_id = ?",
            (employee_id, source_type, source_id),
        )
        if existing:
            return False
        self.execute(
            """
            INSERT INTO points_transactions (employee_id, points, reason, source_type, source_id)
            VALUES (?, ?, ?, ?, ?)
            """,
            (employee_id, points, reason, source_type, source_id),
        )
        return True

    def total_xp(self, employee_id: int) -> int:
        row = self.fetch_one(
            "SELECT COALESCE(SUM(points), 0) AS total FROM points_transactions WHERE employee_id = ?",
            (employee_id,),
        )
        return row["total"] if row else 0

    def transactions_for(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            "SELECT * FROM points_transactions WHERE employee_id = ? ORDER BY created_at DESC", (employee_id,)
        )

    def all_achievements(self) -> list[dict]:
        return self.fetch_all("SELECT * FROM achievements ORDER BY id")

    def earned_achievements(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            """
            SELECT a.*, ea.earned_at FROM achievements a
            JOIN employee_achievements ea ON ea.achievement_id = a.id
            WHERE ea.employee_id = ?
            ORDER BY ea.earned_at DESC
            """,
            (employee_id,),
        )

    def has_achievement(self, employee_id: int, achievement_code: str) -> bool:
        row = self.fetch_one(
            """
            SELECT 1 AS present FROM employee_achievements ea
            JOIN achievements a ON a.id = ea.achievement_id
            WHERE ea.employee_id = ? AND a.code = ?
            """,
            (employee_id, achievement_code),
        )
        return row is not None

    def award_achievement(self, employee_id: int, achievement_code: str) -> bool:
        achievement = self.fetch_one("SELECT id FROM achievements WHERE code = ?", (achievement_code,))
        if not achievement:
            return False
        if self.has_achievement(employee_id, achievement_code):
            return False
        self.execute(
            "INSERT INTO employee_achievements (employee_id, achievement_id) VALUES (?, ?)",
            (employee_id, achievement["id"]),
        )
        return True

    def log_checkin(self, employee_id: int, work_mode: str, goal: str, note: str = "") -> int:
        return self.execute(
            "INSERT INTO weekly_checkins (employee_id, work_mode, goal, note) VALUES (?, ?, ?, ?)",
            (employee_id, work_mode, goal, note),
        )

    def checkins_for(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            "SELECT * FROM weekly_checkins WHERE employee_id = ? ORDER BY created_at DESC", (employee_id,)
        )

    def list_quizzes(self) -> list[dict]:
        return self.fetch_all("SELECT * FROM quizzes ORDER BY id")

    def questions_for_quiz(self, quiz_id: int) -> list[dict]:
        rows = self.fetch_all("SELECT * FROM quiz_questions WHERE quiz_id = ?", (quiz_id,))
        for row in rows:
            row["options"] = json.loads(row["options_json"])
        return rows

    def record_quiz_attempt(
        self, quiz_id: int, question_id: int, employee_id: int, selected_index: int, correct_index: int
    ) -> dict:
        is_correct = int(selected_index == correct_index)
        points_awarded = 5 if is_correct else 0
        already_attempted = self.fetch_one(
            "SELECT 1 AS present FROM quiz_attempts WHERE question_id = ? AND employee_id = ?",
            (question_id, employee_id),
        )
        if already_attempted:
            points_awarded = 0
        self.execute(
            """
            INSERT INTO quiz_attempts (quiz_id, question_id, employee_id, selected_index, is_correct, points_awarded)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (quiz_id, question_id, employee_id, selected_index, is_correct, points_awarded),
        )
        return {"is_correct": bool(is_correct), "points_awarded": points_awarded, "already_attempted": bool(already_attempted)}

    def quiz_points_earned(self, employee_id: int) -> int:
        row = self.fetch_one(
            "SELECT COALESCE(SUM(points_awarded), 0) AS total FROM quiz_attempts WHERE employee_id = ?",
            (employee_id,),
        )
        return row["total"] if row else 0
