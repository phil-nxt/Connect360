"""Admin console for Connect360 data — run from a terminal, independent of agent chat.

Operates on the same SQLite file the agent uses. When CONNECT360_S3_BUCKET is set (as it
is on the deployed Runtime, via agentcore/cdk/lib/cdk-stack.ts), reads pull the live
database down first and writes push the result back up, so console changes show up in
the next agent invocation and vice versa.

Examples:
    uv run python -m database.admin_cli sql "SELECT id, name FROM employees LIMIT 5"
    uv run python -m database.admin_cli import-csv employees new_hires.csv
    uv run python -m database.admin_cli pull   # inspect the live DB locally, e.g. with sqlite3
    uv run python -m database.admin_cli push   # publish local edits (e.g. from sqlite3) back
"""

import argparse
import csv

from database.db import connection, db_path, init_db, sync_from_s3, sync_to_s3


def cmd_pull(_args: argparse.Namespace) -> None:
    sync_from_s3(force=True)
    print(f"Pulled live database to {db_path()}")


def cmd_push(_args: argparse.Namespace) -> None:
    sync_to_s3()
    print(f"Pushed {db_path()} to S3")


def cmd_sql(args: argparse.Namespace) -> None:
    init_db()
    with connection() as conn:
        cur = conn.execute(args.statement)
        if cur.description:
            for row in cur.fetchall():
                print(dict(row))
        else:
            print(f"OK — {cur.rowcount} row(s) affected, lastrowid={cur.lastrowid}")


def cmd_import_csv(args: argparse.Namespace) -> None:
    init_db()
    with open(args.csv_file, newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        print("No rows found in CSV.")
        return
    columns = list(rows[0].keys())
    col_list = ", ".join(columns)
    placeholders = ", ".join("?" for _ in columns)
    values = [tuple(row[c] for c in columns) for row in rows]
    with connection() as conn:
        conn.executemany(f"INSERT INTO {args.table} ({col_list}) VALUES ({placeholders})", values)
    print(f"Imported {len(values)} row(s) into {args.table}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Connect360 admin data console")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("pull", help="Download the live database from S3").set_defaults(func=cmd_pull)
    sub.add_parser("push", help="Upload the local database to S3").set_defaults(func=cmd_push)

    sql_parser = sub.add_parser("sql", help="Run a raw SQL statement (SELECT or INSERT/UPDATE/DELETE)")
    sql_parser.add_argument("statement")
    sql_parser.set_defaults(func=cmd_sql)

    csv_parser = sub.add_parser("import-csv", help="Bulk-insert a CSV file into a table")
    csv_parser.add_argument("table", help="Target table name, e.g. employees")
    csv_parser.add_argument("csv_file", help="Path to a CSV whose header row matches the table's columns")
    csv_parser.set_defaults(func=cmd_import_csv)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
