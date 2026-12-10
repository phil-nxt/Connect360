from repositories.base_repository import BaseRepository

_repo = BaseRepository()


def log_activity(employee_id: int | None, tool_name: str, input_summary: str, output_summary: str) -> None:
    _repo.execute(
        """
        INSERT INTO agent_activity (employee_id, tool_name, input_summary, output_summary)
        VALUES (?, ?, ?, ?)
        """,
        (employee_id, tool_name, input_summary[:500], output_summary[:500]),
    )
