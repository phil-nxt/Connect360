"""Lets tools/*.py be imported both by the Strands agent (app/agent, has `strands` installed)
and by the Streamlit frontend (separate uv env, no `strands`) without duplicating logic."""

try:
    from strands import tool
except ImportError:
    def tool(func):
        return func
