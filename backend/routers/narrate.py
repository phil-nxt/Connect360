from functools import lru_cache

import boto3
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/api", tags=["narrate"])

MODEL_ID = "global.anthropic.claude-sonnet-5-5"


class NarrateBody(BaseModel):
    prompt: str
    fallback: str


@lru_cache
def _client():
    return boto3.client("bedrock-runtime")


@router.post("/narrate")
def narrate(body: NarrateBody):
    """Turns an already-computed fact/reason list into a warm sentence. Bedrock never supplies
    or edits the underlying score/decision — only called with text the backend already decided.
    Falls back to the raw reasons if Bedrock is unreachable, so the UI still works without AWS creds.
    """
    try:
        resp = _client().converse(
            modelId=MODEL_ID,
            messages=[{"role": "user", "content": [{"text": body.prompt}]}],
            inferenceConfig={"maxTokens": 150, "temperature": 0.4},
        )
        text = resp["output"]["message"]["content"][0]["text"].strip()
        return {"text": text, "source": "bedrock"}
    except Exception:
        return {"text": body.fallback, "source": "fallback"}
