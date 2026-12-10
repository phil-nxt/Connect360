import boto3
import streamlit as st

MODEL_ID = "global.anthropic.claude-sonnet-5-5"


@st.cache_resource
def _client():
    return boto3.client("bedrock-runtime")


@st.cache_data(ttl=900, show_spinner=False)
def explain(prompt: str, fallback: str) -> str:
    """Ask Bedrock to phrase an explanation from facts already computed deterministically.
    Bedrock only narrates — it never supplies or edits the underlying score/decision."""
    try:
        resp = _client().converse(
            modelId=MODEL_ID,
            messages=[{"role": "user", "content": [{"text": prompt}]}],
            inferenceConfig={"maxTokens": 150, "temperature": 0.4},
        )
        return resp["output"]["message"]["content"][0]["text"].strip()
    except Exception:
        return fallback
