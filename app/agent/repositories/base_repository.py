import sqlite3
from typing import Any, Iterable

from database.db import connection


def rows_to_dicts(rows: Iterable[sqlite3.Row]) -> list[dict[str, Any]]:
    return [dict(row) for row in rows]


class BaseRepository:
    def fetch_all(self, query: str, params: tuple = ()) -> list[dict[str, Any]]:
        with connection() as conn:
            cur = conn.execute(query, params)
            return rows_to_dicts(cur.fetchall())

    def fetch_one(self, query: str, params: tuple = ()) -> dict[str, Any] | None:
        with connection() as conn:
            cur = conn.execute(query, params)
            row = cur.fetchone()
            return dict(row) if row else None

    def execute(self, query: str, params: tuple = ()) -> int:
        with connection() as conn:
            cur = conn.execute(query, params)
            return cur.lastrowid

    def execute_many(self, query: str, params_list: list[tuple]) -> None:
        with connection() as conn:
            conn.executemany(query, params_list)
