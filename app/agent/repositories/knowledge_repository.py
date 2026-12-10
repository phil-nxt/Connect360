from repositories.base_repository import BaseRepository


class KnowledgeRepository(BaseRepository):
    def search(self, query: str) -> list[dict]:
        query = (query or "").lower().strip()
        docs = self.fetch_all(
            """
            SELECT d.*, s.name AS source_name, s.owner AS source_owner, s.url AS source_url
            FROM knowledge_documents d
            JOIN knowledge_sources s ON s.id = d.source_id
            """
        )
        if not query:
            return docs
        matches = []
        for doc in docs:
            haystack = f"{doc['title']} {doc['keywords']} {doc['category']}".lower()
            if query in haystack or any(word in haystack for word in query.split()):
                matches.append(doc)
        return matches

    def all_sources(self) -> list[dict]:
        return self.fetch_all("SELECT * FROM knowledge_sources ORDER BY name")

    def add_document(self, source_id: int, title: str, category: str, content: str, keywords: str, effective_date: str) -> int:
        return self.execute(
            """
            INSERT INTO knowledge_documents (source_id, title, category, content, keywords, effective_date)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (source_id, title, category, content, keywords, effective_date),
        )
