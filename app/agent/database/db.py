import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

_THIS_DIR = Path(__file__).resolve().parent
_DEFAULT_DB_PATH = _THIS_DIR / "connect360.db"
_SCHEMA_PATH = _THIS_DIR / "schema.sql"


def db_path() -> str:
    return os.environ.get("CONNECT360_DB_PATH", str(_DEFAULT_DB_PATH))


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(db_path())
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextmanager
def connection():
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(reset: bool = False) -> None:
    if reset and os.path.exists(db_path()):
        os.remove(db_path())
    with connection() as conn:
        conn.executescript(_SCHEMA_PATH.read_text())


if __name__ == "__main__":
    init_db(reset=True)
    print(f"Initialized Connect360 database at {db_path()}")
