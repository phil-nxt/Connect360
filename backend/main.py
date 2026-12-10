from backend import deps  # noqa: F401  (sets up sys.path to app/agent before anything else)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.routers import (
    auth,
    communities,
    connections,
    employees,
    insights,
    knowledge,
    missions,
    narrate,
    play,
    profile_media,
)

app = FastAPI(title="Connect360 API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    from database.db import init_db

    deps.ensure_demo_db()
    init_db()


for router in (auth, employees, connections, communities, missions, play, knowledge, insights, narrate, profile_media):
    app.include_router(router.router)
app.include_router(profile_media.feed_router)

app.mount("/api/media", StaticFiles(directory=profile_media.MEDIA_DIR), name="media")


@app.get("/api/health")
def health():
    return {"status": "ok"}
