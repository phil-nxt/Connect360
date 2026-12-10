import json
from functools import lru_cache

import boto3

MODEL_ID = "global.anthropic.claude-sonnet-5-5"

# Only used if Bedrock is unreachable — a small safety net, not the primary guardrail.
_FALLBACK_TERMS = [
    "fuck", "shit", "bitch", "asshole", "bastard", "slut", "whore",
    "nigger", "faggot", "retard", "cunt",
]


@lru_cache
def _client():
    return boto3.client("bedrock-runtime")


def check_offensive(text: str) -> tuple[bool, str]:
    """Guardrail for user-authored profile content (experience entries, bios, captions).

    Returns (is_offensive, reason). Blocks hate speech, slurs, harassment, sexual content,
    and threats before they're saved — a professional networking platform shouldn't let that
    through. Falls back to a small keyword list if Bedrock is unreachable, same pattern as
    routers/narrate.py, so the guardrail still does *something* without AWS creds.
    """
    if not text or not text.strip():
        return False, ""
    try:
        resp = _client().converse(
            modelId=MODEL_ID,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "text": (
                                "You are a content moderator for a professional workplace networking "
                                "platform (like LinkedIn). Decide if the user-submitted text below contains "
                                "hate speech, slurs, harassment, sexual content, threats, or anything else "
                                "inappropriate for a professional platform. Respond with ONLY compact JSON, "
                                'no other text: {"offensive": true|false, "reason": "<short reason, empty if not offensive>"}'
                                f"\n\nText: {text}"
                            )
                        }
                    ],
                }
            ],
            inferenceConfig={"maxTokens": 100, "temperature": 0},
        )
        raw = resp["output"]["message"]["content"][0]["text"].strip()
        data = json.loads(raw)
        offensive = bool(data.get("offensive"))
        reason = str(data.get("reason") or "").strip()
        return offensive, reason or "This isn't appropriate for a professional platform."
    except Exception:
        lowered = text.lower()
        if any(term in lowered for term in _FALLBACK_TERMS):
            return True, "This isn't appropriate for a professional platform."
        return False, ""
