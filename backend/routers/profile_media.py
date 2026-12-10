import os
import uuid
from pathlib import Path

from backend import deps  # noqa: F401  (sets up sys.path to app/agent before the imports below)
from backend.moderation import check_offensive

from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel

from repositories.profile_media_repository import ProfileMediaRepository

router = APIRouter(prefix="/api/employees", tags=["profile-media"])
feed_router = APIRouter(prefix="/api", tags=["profile-media"])
_media = ProfileMediaRepository()

MEDIA_DIR = Path(os.environ.get("CONNECT360_MEDIA_DIR", Path(__file__).resolve().parent.parent / "media_uploads"))
MEDIA_DIR.mkdir(parents=True, exist_ok=True)

PHOTO_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
VIDEO_TYPES = {"video/mp4", "video/webm", "video/quicktime"}
MAX_PHOTO_BYTES = 8 * 1024 * 1024
MAX_VIDEO_BYTES = 60 * 1024 * 1024


def _save_media(employee_id: int, file: UploadFile, media_type: str, allowed_types: set[str], max_bytes: int) -> dict:
    if file.content_type not in allowed_types:
        raise HTTPException(400, f"Unsupported {media_type} type: {file.content_type}")
    data = file.file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise HTTPException(400, f"{media_type.capitalize()} exceeds the {max_bytes // (1024 * 1024)}MB limit")

    ext = Path(file.filename or "").suffix
    stored_name = f"{employee_id}-{media_type}-{uuid.uuid4().hex}{ext}"
    (MEDIA_DIR / stored_name).write_bytes(data)

    media_id = _media.add_media(employee_id, media_type, stored_name, file.filename, file.content_type)
    return {"id": media_id, "media_type": media_type, "url": f"/api/media/{stored_name}"}


@router.post("/{employee_id}/photo")
def upload_photo(employee_id: int, file: UploadFile = File(...)) -> dict:
    return _save_media(employee_id, file, "photo", PHOTO_TYPES, MAX_PHOTO_BYTES)


@router.post("/{employee_id}/video")
def upload_video(employee_id: int, file: UploadFile = File(...)) -> dict:
    return _save_media(employee_id, file, "video", VIDEO_TYPES, MAX_VIDEO_BYTES)


@router.get("/{employee_id}/media")
def list_media(employee_id: int) -> dict:
    rows = _media.list_media(employee_id)
    return {"media": [{**row, "url": f"/api/media/{row['filename']}"} for row in rows]}


@feed_router.get("/media-feed")
def media_feed(limit: int = 60) -> dict:
    """Company-wide feed — every employee's photos/videos, newest first. Used by Home's
    media strip so an upload is visible to everyone, not just the person who posted it."""
    rows = _media.list_all_media(limit)
    return {"media": [{**row, "url": f"/api/media/{row['filename']}"} for row in rows]}


class ExperienceBody(BaseModel):
    title: str
    company: str
    start_date: str
    end_date: str | None = None
    description: str = ""


@router.get("/{employee_id}/experiences")
def list_experiences(employee_id: int) -> dict:
    return {"experiences": _media.list_experiences(employee_id)}


@router.post("/{employee_id}/experiences")
def add_experience(employee_id: int, body: ExperienceBody) -> dict:
    offensive, reason = check_offensive(f"{body.title} at {body.company}. {body.description}")
    if offensive:
        raise HTTPException(422, f"This couldn't be posted: {reason}")

    exp_id = _media.add_experience(employee_id, body.title, body.company, body.start_date, body.end_date, body.description)
    return {"id": exp_id}
