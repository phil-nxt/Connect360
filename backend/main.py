from backend import deps  # noqa: F401  (sets up sys.path to app/agent before anything else)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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


for router in (auth, employees, connections, communities, missions, play, knowledge, insights, narrate):
    app.include_router(router.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
