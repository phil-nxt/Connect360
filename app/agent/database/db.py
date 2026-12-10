import os
import sqlite3
import threading
from contextlib import contextmanager
from pathlib import Path

_THIS_DIR = Path(__file__).resolve().parent
_DEFAULT_DB_PATH = _THIS_DIR / "connect360.db"
_SCHEMA_PATH = _THIS_DIR / "schema.sql"

# Set when deployed (see agentcore/cdk/lib/cdk-stack.ts) so writes survive Runtime cold
# starts/restarts instead of resetting to the CodeZip's seeded snapshot. Unset for local dev.
_S3_BUCKET_ENV = "CONNECT360_S3_BUCKET"
_S3_KEY_ENV = "CONNECT360_S3_KEY"
_DEFAULT_S3_KEY = "connect360.db"

_s3_pulled = False
_s3_lock = threading.Lock()


def db_path() -> str:
    return os.environ.get("CONNECT360_DB_PATH", str(_DEFAULT_DB_PATH))


def _s3_config() -> tuple[str, str] | None:
    bucket = os.environ.get(_S3_BUCKET_ENV)
    if not bucket:
        return None
    return bucket, os.environ.get(_S3_KEY_ENV, _DEFAULT_S3_KEY)


def sync_from_s3(force: bool = False) -> None:
    """Pull the live database from S3 into db_path(), once per process unless forced."""
    global _s3_pulled
    config = _s3_config()
    if not config:
        return
    with _s3_lock:
        if _s3_pulled and not force:
            return
        import boto3
        from botocore.exceptions import ClientError

        bucket, key = config
        try:
            boto3.client("s3").download_file(bucket, key, db_path())
        except ClientError as exc:
            if exc.response.get("Error", {}).get("Code") not in ("404", "NoSuchKey"):
                raise
        _s3_pulled = True


def sync_to_s3() -> None:
    """Push db_path() up to S3. No-op when CONNECT360_S3_BUCKET isn't set (local dev)."""
    config = _s3_config()
    if not config:
        return
    import boto3

    bucket, key = config
    boto3.client("s3").upload_file(db_path(), bucket, key)


def get_connection() -> sqlite3.Connection:
    sync_from_s3()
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
        if conn.total_changes > 0:
            sync_to_s3()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(reset: bool = False) -> None:
    global _s3_pulled
    if reset:
        if os.path.exists(db_path()):
            os.remove(db_path())
        # Skip the S3 pull this once — otherwise get_connection() below would restore the
        # very copy we just deleted before executescript() gets a chance to rebuild it.
        with _s3_lock:
            _s3_pulled = True
    with connection() as conn:
        conn.executescript(_SCHEMA_PATH.read_text())
        _migrate(conn)
    if reset:
        sync_to_s3()


def _migrate(conn: sqlite3.Connection) -> None:
    """CREATE TABLE IF NOT EXISTS in schema.sql doesn't add columns to a table that already
    exists on disk from before this column existed — patch those in here, idempotently."""
    try:
        conn.execute("ALTER TABLE employees ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 1")
    except sqlite3.OperationalError:
        pass  # column already exists
    try:
        conn.execute("ALTER TABLE employee_media ADD COLUMN caption TEXT")
    except sqlite3.OperationalError:
        pass  # column already exists

    # Text-only posts need media_type='text' and a nullable filename — both require rebuilding
    # the table on SQLite (CHECK constraints and NOT NULL can't be altered in place).
    row = conn.execute(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'employee_media'"
    ).fetchone()
    if row and "'text'" not in row[0]:
        conn.execute("PRAGMA foreign_keys = OFF")
        conn.execute("ALTER TABLE employee_media RENAME TO employee_media_old")
        conn.execute(
            """
            CREATE TABLE employee_media (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
                media_type TEXT NOT NULL CHECK (media_type IN ('photo','video','text')),
                filename TEXT,
                original_name TEXT,
                content_type TEXT,
                caption TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            )
            """
        )
        conn.execute(
            """
            INSERT INTO employee_media (id, employee_id, media_type, filename, original_name, content_type, caption, created_at)
            SELECT id, employee_id, media_type, filename, original_name, content_type, caption, created_at FROM employee_media_old
            """
        )
        conn.execute("DROP TABLE employee_media_old")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_employee_media_employee ON employee_media(employee_id)")
        conn.execute("PRAGMA foreign_keys = ON")


if __name__ == "__main__":
    init_db(reset=True)
    print(f"Initialized Connect360 database at {db_path()}")
