from repositories.base_repository import BaseRepository


class ProfileMediaRepository(BaseRepository):
    def add_media(self, employee_id: int, media_type: str, filename: str, original_name: str | None, content_type: str | None) -> int:
        return self.execute(
            "INSERT INTO employee_media (employee_id, media_type, filename, original_name, content_type) "
            "VALUES (?,?,?,?,?)",
            (employee_id, media_type, filename, original_name, content_type),
        )

    def list_media(self, employee_id: int) -> list[dict]:
        return self.fetch_all(
            "SELECT id, media_type, filename, original_name, created_at FROM employee_media "
            "WHERE employee_id = ? ORDER BY created_at DESC",
            (employee_id,),
        )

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
