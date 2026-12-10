from backend import deps  # noqa: F401

from fastapi import APIRouter
from pydantic import BaseModel

from tools.growth_knowledge import ask_dgs

router = APIRouter(prefix="/api", tags=["knowledge"])


class AskBody(BaseModel):
    question: str


@router.post("/ask-dgs")
def ask(body: AskBody):
    return ask_dgs(body.question)
