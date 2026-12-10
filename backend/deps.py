import os
import sys
from pathlib import Path

AGENT_DIR = Path(__file__).resolve().parent.parent / "app" / "agent"
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

os.environ.setdefault("CONNECT360_DB_PATH", str(AGENT_DIR / "database" / "connect360.db"))


def ensure_demo_db() -> None:
    db_file = Path(os.environ["CONNECT360_DB_PATH"])
    if not db_file.exists():
        # Pull the live database down first (no-op if CONNECT360_S3_BUCKET isn't set) —
        # otherwise a fresh container would always reseed and overwrite real S3 data on
        # its first write, since seed(reset=True) publishes whatever it builds back to S3.
        from database.db import sync_from_s3

        sync_from_s3(force=True)
    if not db_file.exists():
        from database.seed import seed

        seed(reset=True)
