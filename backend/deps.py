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
        from database.seed import seed

        seed(reset=True)
