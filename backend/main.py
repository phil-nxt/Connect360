from pathlib import Path

from backend import deps  # noqa: F401  (sets up sys.path to app/agent before anything else)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.routers import (
    auth,
    chat,
    communities,
    connections,
    employees,
    insights,
    knowledge,
    missions,
    narrate,
    play,
    profile_media,
    serendipity,
)

app = FastAPI(title="Connect360 API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def no_store_api_responses(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.on_event("startup")
def startup() -> None:
    from database.db import init_db

    deps.ensure_demo_db()
    init_db()


for router in (auth, employees, connections, communities, missions, play, knowledge, insights, narrate, chat, profile_media, serendipity):
    app.include_router(router.router)
app.include_router(profile_media.feed_router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


# Production container build only — local dev serves the frontend separately via `npm run
# dev` (see README.md). When frontend-react/dist exists (built into the image by Dockerfile),
# serve it as the SPA at "/" so the one public URL opens straight to the app for anyone.
_FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend-react" / "dist"
if _FRONTEND_DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=_FRONTEND_DIST / "assets"), name="spa-assets")

    @app.get("/{full_path:path}")
    def spa(full_path: str):
        candidate = _FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(_FRONTEND_DIST / "index.html")
