import logging
import uuid
from pathlib import Path

from backend import deps  # noqa: F401  (sets up sys.path to app/agent before the imports below)
from backend.moderation import check_offensive

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel

from repositories.profile_media_repository import ProfileMediaRepository
from services import media_storage

router = APIRouter(prefix="/api/employees", tags=["profile-media"])
feed_router = APIRouter(prefix="/api", tags=["profile-media"])
_media = ProfileMediaRepository()
logger = logging.getLogger("connect360.profile_media")

PHOTO_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
VIDEO_TYPES = {"video/mp4", "video/webm", "video/quicktime"}
MAX_PHOTO_BYTES = 8 * 1024 * 1024
MAX_VIDEO_BYTES = 60 * 1024 * 1024
MAX_CAPTION_LEN = 500


def _save_media(
    employee_id: int, file: UploadFile, media_type: str, allowed_types: set[str], max_bytes: int,
    caption: str | None,
) -> dict:
    if file.content_type not in allowed_types:
        raise HTTPException(400, f"Unsupported {media_type} type: {file.content_type}")
    data = file.file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise HTTPException(400, f"{media_type.capitalize()} exceeds the {max_bytes // (1024 * 1024)}MB limit")

    caption = (caption or "").strip()[:MAX_CAPTION_LEN] or None
    if caption:
        offensive, reason = check_offensive(caption)
        if offensive:
            raise HTTPException(422, f"This couldn't be posted: {reason}")

    ext = Path(file.filename or "").suffix
    stored_name = f"{employee_id}-{media_type}-{uuid.uuid4().hex}{ext}"
    key = media_storage.save(employee_id, stored_name, data, file.content_type)
    location = media_storage.location_hint(key)
    logger.info("employee %s uploaded %s (%d bytes) -> %s", employee_id, media_type, len(data), location)

    media_id = _media.add_media(employee_id, media_type, key, file.filename, file.content_type, caption)
    return {
        "id": media_id, "media_type": media_type, "caption": caption, "url": f"/api/media/{key}",
        "storage_location": location,
    }


class TextPostBody(BaseModel):
    caption: str


@router.post("/{employee_id}/posts")
def create_text_post(employee_id: int, body: TextPostBody) -> dict:
    caption = body.caption.strip()[:MAX_CAPTION_LEN]
    if not caption:
        raise HTTPException(400, "A text-only post needs some text.")
    offensive, reason = check_offensive(caption)
    if offensive:
        raise HTTPException(422, f"This couldn't be posted: {reason}")

    media_id = _media.add_media(employee_id, "text", None, None, None, caption)
    return {"id": media_id, "media_type": "text", "caption": caption, "url": None}


@router.post("/{employee_id}/photo")
def upload_photo(employee_id: int, file: UploadFile = File(...), caption: str = Form("")) -> dict:
    return _save_media(employee_id, file, "photo", PHOTO_TYPES, MAX_PHOTO_BYTES, caption)


@router.post("/{employee_id}/video")
def upload_video(employee_id: int, file: UploadFile = File(...), caption: str = Form("")) -> dict:
    return _save_media(employee_id, file, "video", VIDEO_TYPES, MAX_VIDEO_BYTES, caption)


@router.get("/{employee_id}/media")
def list_media(employee_id: int) -> dict:
    rows = _media.list_media(employee_id)
    return {
        "media": [
            {
                **row,
                "url": f"/api/media/{row['filename']}" if row["filename"] else None,
                "storage_location": media_storage.location_hint(row["filename"]) if row["filename"] else None,
            }
            for row in rows
        ]
    }


@router.delete("/{employee_id}/media/{media_id}")
def delete_media(employee_id: int, media_id: int) -> dict:
    row = _media.get_media(media_id)
    if not row or row["employee_id"] != employee_id:
        raise HTTPException(404, "Media not found")
    if row["filename"]:
        logger.info("employee %s deleting %s", employee_id, media_storage.location_hint(row["filename"]))
        media_storage.delete(row["filename"])
    _media.delete_media(media_id)
    return {"deleted": media_id}


@feed_router.get("/media/{key:path}")
def get_media_object(key: str):
    try:
        data, content_type = media_storage.read(key)
    except Exception:
        raise HTTPException(404, "Media object not found")
    return Response(content=data, media_type=content_type or "application/octet-stream")


@feed_router.post("/media/{media_id}/like")
def toggle_like(media_id: int, employee_id: int) -> dict:
    return _media.toggle_like(media_id, employee_id)


@feed_router.get("/media-feed")
def media_feed(limit: int = 60, viewer_employee_id: int | None = None) -> dict:
    """Company-wide feed — every employee's posts, newest first by default. Pass
    viewer_employee_id to re-rank toward the viewer's department, role band and interests
    (see ProfileMediaRepository._personalize) — a deterministic, explainable boost, not an
    ML ranking model."""
    rows = _media.list_all_media(limit, viewer_employee_id)
    return {
        "media": [
            {**row, "url": f"/api/media/{row['filename']}" if row["filename"] else None}
            for row in rows
        ]
    }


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
