from repositories.base_repository import BaseRepository


class EmbeddingRepository(BaseRepository):
    def get(self, employee_id: int) -> dict | None:
        return self.fetch_one("SELECT * FROM employee_embeddings WHERE employee_id = ?", (employee_id,))

    def upsert(self, employee_id: int, model_id: str, embedding: bytes, source_text: str) -> None:
        self.execute(
            """
            INSERT INTO employee_embeddings (employee_id, model_id, embedding, source_text, updated_at)
            VALUES (?, ?, ?, ?, datetime('now'))
            ON CONFLICT(employee_id) DO UPDATE SET
                model_id = excluded.model_id,
                embedding = excluded.embedding,
                source_text = excluded.source_text,
                updated_at = excluded.updated_at
            """,
            (employee_id, model_id, embedding, source_text),
        )

    def all_for(self, employee_ids: list[int]) -> dict[int, dict]:
        if not employee_ids:
            return {}
        placeholders = ",".join("?" for _ in employee_ids)
        rows = self.fetch_all(
            f"SELECT * FROM employee_embeddings WHERE employee_id IN ({placeholders})", tuple(employee_ids)
        )
        return {row["employee_id"]: row for row in rows}
