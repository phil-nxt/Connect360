from database.db import connection
from repositories.base_repository import BaseRepository


class ConnectionRepository(BaseRepository):
    def create_request(self, requester_id: int, recipient_id: int, reason: str, note: str = "") -> int:
        return self.execute(
            """
            INSERT INTO connection_requests (requester_id, recipient_id, reason, note)
            VALUES (?, ?, ?, ?)
            """,
            (requester_id, recipient_id, reason, note),
        )

    def respond_to_request(self, request_id: int, accept: bool) -> None:
        status = "accepted" if accept else "declined"
        with connection() as conn:
            conn.execute(
                "UPDATE connection_requests SET status = ?, responded_at = datetime('now') WHERE id = ?",
                (status, request_id),
            )
            if accept:
                req = conn.execute(
                    "SELECT requester_id, recipient_id FROM connection_requests WHERE id = ?", (request_id,)
                ).fetchone()
                a, b = sorted([req["requester_id"], req["recipient_id"]])
                conn.execute(
                    "INSERT OR IGNORE INTO connections (employee_a_id, employee_b_id) VALUES (?, ?)", (a, b)
                )

    def requests_for(self, employee_id: int, status: str = "pending") -> list[dict]:
        return self.fetch_all(
            "SELECT * FROM connection_requests WHERE recipient_id = ? AND status = ? ORDER BY created_at DESC",
            (employee_id, status),
        )

    def requests_for_detailed(self, employee_id: int, status: str = "pending") -> list[dict]:
        return self.fetch_all(
            """
            SELECT cr.*, e.name AS requester_name, e.role_title AS requester_role_title,
                   e.department AS requester_department, e.avatar_initials AS requester_avatar_initials
            FROM connection_requests cr
            JOIN employees e ON e.id = cr.requester_id
            WHERE cr.recipient_id = ? AND cr.status = ?
            ORDER BY cr.created_at DESC
            """,
            (employee_id, status),
        )

    def sent_requests(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            "SELECT * FROM connection_requests WHERE requester_id = ? ORDER BY created_at DESC", (employee_id,)
        )

    def connections_for(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            """
            SELECT * FROM connections WHERE employee_a_id = ? OR employee_b_id = ?
            ORDER BY created_at DESC
            """,
            (employee_id, employee_id),
        )

    def connection_count(self, employee_id: int) -> int:
        row = self.fetch_one(
            "SELECT COUNT(*) AS n FROM connections WHERE employee_a_id = ? OR employee_b_id = ?",
            (employee_id, employee_id),
        )
        return row["n"] if row else 0

    def request_mentoring_session(self, mentor_id: int, mentee_id: int, mode: str, topic: str) -> int:
        return self.execute(
            """
            INSERT INTO mentoring_sessions (mentor_id, mentee_id, mode, topic)
            VALUES (?, ?, ?, ?)
            """,
            (mentor_id, mentee_id, mode, topic),
        )

    def mentoring_sessions_for(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            "SELECT * FROM mentoring_sessions WHERE mentor_id = ? OR mentee_id = ? ORDER BY created_at DESC",
            (employee_id, employee_id),
        )

    def mentoring_sessions_for_detailed(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            """
            SELECT ms.*,
                   mentor.name AS mentor_name, mentor.avatar_initials AS mentor_avatar_initials,
                   mentee.name AS mentee_name, mentee.avatar_initials AS mentee_avatar_initials
            FROM mentoring_sessions ms
            JOIN employees mentor ON mentor.id = ms.mentor_id
            JOIN employees mentee ON mentee.id = ms.mentee_id
            WHERE ms.mentor_id = ? OR ms.mentee_id = ?
            ORDER BY ms.created_at DESC
            """,
            (employee_id, employee_id),
        )

    def respond_to_mentoring_session(self, session_id: int, status: str) -> None:
        self.execute(
            "UPDATE mentoring_sessions SET status = ? WHERE id = ?",
            (status, session_id),
        )
