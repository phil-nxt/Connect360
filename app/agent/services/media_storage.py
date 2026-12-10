"""Profile media (photos/videos) storage.

When CONNECT360_MEDIA_BUCKET is set, every object is written under its own employee
prefix — s3://<bucket>/employees/<employee_id>/<stored_name> — so each user's uploads are
isolated and a delete only ever removes that one user's object. Unset (plain local dev),
everything falls back to a local directory on disk.
"""

import os
from pathlib import Path

_BUCKET_ENV = "CONNECT360_MEDIA_BUCKET"
_LOCAL_DIR = Path(os.environ.get("CONNECT360_MEDIA_DIR", Path(__file__).resolve().parent.parent.parent.parent / "backend" / "media_uploads"))


def _bucket() -> str | None:
    return os.environ.get(_BUCKET_ENV)


def object_key(employee_id: int, stored_name: str) -> str:
    return f"employees/{employee_id}/{stored_name}"


def save(employee_id: int, stored_name: str, data: bytes, content_type: str | None) -> str:
    """Store the object and return the key to persist in the database."""
    bucket = _bucket()
    if bucket:
        import boto3

        key = object_key(employee_id, stored_name)
        boto3.client("s3").put_object(
            Bucket=bucket, Key=key, Body=data, ContentType=content_type or "application/octet-stream"
        )
        return key

    _LOCAL_DIR.mkdir(parents=True, exist_ok=True)
    (_LOCAL_DIR / stored_name).write_bytes(data)
    return stored_name


def read(key: str) -> tuple[bytes, str | None]:
    bucket = _bucket()
    if bucket:
        import boto3

        obj = boto3.client("s3").get_object(Bucket=bucket, Key=key)
        return obj["Body"].read(), obj.get("ContentType")

    path = _LOCAL_DIR / key
    return path.read_bytes(), None


def delete(key: str) -> None:
    bucket = _bucket()
    if bucket:
        import boto3

        boto3.client("s3").delete_object(Bucket=bucket, Key=key)
        return

    path = _LOCAL_DIR / key
    path.unlink(missing_ok=True)


def location_hint(key: str) -> str:
    """Human-readable storage location, for developer/debug display only."""
    bucket = _bucket()
    if bucket:
        return f"s3://{bucket}/{key}"
    return str(_LOCAL_DIR / key)
