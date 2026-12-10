# Connect360 — Discover · Connect · Grow

An AI-powered employee experience platform for Dentsu, built on Amazon Bedrock AgentCore
(Strands agent) + a Streamlit frontend + SQLite. This is a workshop/demo build — see
"Known limitations" below before treating anything here as production.

## Architecture

```
Connect360/
├── app.py                  # Streamlit entrypoint (root UI)
├── frontend/                # One module per nav page + shared styling/nav/demo-user switcher
│   ├── common.py            # CSS, sidebar nav, demo role switcher, weekly check-in dialog
│   ├── bedrock_helper.py     # Thin Bedrock Converse wrapper used to *narrate* precomputed facts
│   └── home.py, people.py, opportunities.py, missions.py, passport.py,
│       play_learn.py, growth.py, knowledge.py, insights.py, profile.py
│
└── app/agent/                # The AgentCore CodeZip deployment unit (Strands agent)
    ├── main.py                # Agent entrypoint — wires all 17 tools + system prompt
    ├── database/
    │   ├── schema.sql          # 25-table SQLite schema
    │   ├── db.py                # Connection management + init
    │   └── seed.py              # Fictional demo data (Ananya Jay end-to-end scenario)
    ├── repositories/            # One repository per domain area (pure SQL, no business logic)
    ├── services/                 # Deterministic business logic: scoring, matching,
    │                              recommendation, gamification, analytics
    └── tools/                    # 6 Strands @tool-decorated modules the agent calls
```

**Why two Python environments?** `app/agent` is the unit AgentCore deploys as a CodeZip —
it owns `database/`, `repositories/`, `services/`, and `tools/` so they ship with the agent.
The root-level Streamlit app is local-only; it adds `app/agent` to `sys.path` and imports the
same repositories/services/tools directly (no HTTP hop) for local demo speed. `tools/_compat.py`
lets the tool modules import cleanly in both environments, since only the agent env has
`strands` installed.

## Why Bedrock never computes a score

Every match percentage, XP amount, and achievement-eligibility check is deterministic Python
in `services/scoring.py`, `services/matching.py`, and `services/gamification.py`. Bedrock is
used in two places only:
1. **The Strands agent** (`app/agent/main.py`) — narrates tool outputs conversationally; its
   system prompt explicitly forbids recomputing a number.
2. **`frontend/bedrock_helper.py`** — turns already-computed `why` reasons into a warm sentence
   on dashboard/opportunity cards. If Bedrock is unreachable, it falls back to the raw reasons
   list, so the UI still works without AWS credentials.

## Setup

Prerequisites: Python 3.12, [uv](https://docs.astral.sh/uv/), Node.js 22 (via nvm) for the
AgentCore CLI, AWS credentials with Bedrock access, region read from `$AWS_REGION`.

```bash
# One-time: install the AgentCore CLI (needs Node 22+)
nvm install 22 && nvm use 22
npm install -g @aws/agentcore

# Seed the demo database (resets it)
cd app/agent
uv run python -m database.seed

# Run the agent locally (Strands + Bedrock, port 8090 — 8080 is taken by Code Editor)
agentcore dev --port 8090
# curl -X POST http://127.0.0.1:8090/invocations -d '{"prompt": "..."}'

# In another terminal: run the Streamlit UI
cd ../..          # back to Connect360/
uv sync
uv run streamlit run app.py --server.port 8502 --server.address 127.0.0.1
# Open $WORKSHOP_URL/private-app/8502/
```

### Deploying the agent

```bash
cd app/agent
agentcore deploy
agentcore invoke "Find Ananya a mentor and explain why."
```

The Streamlit app itself is not deployed by AgentCore — it is a local demo UI. For a
stakeholder-shareable UI, point `frontend/common.py`'s database path at the same SQLite file
or swap the direct function calls for calls to the deployed agent's `/invocations` endpoint
via `boto3.client("bedrock-agentcore")`.

## Demo script: Ananya's end-to-end workflow

1. Open the app — you're signed in as **Ananya Jay** (Program Manager, Bengaluru, Hybrid) by
   default. Use the sidebar "Demo user / role switcher" to act as anyone else (e.g. **Dana
   Osei**, an admin, to see Engagement Insights).
2. **Home** shows her connection count, XP, communities, and an AI-narrated mentor/community/
   mission recommendation.
3. **Swipe to Connect** surfaces Daniel Kim (AI Engineering Lead) with an explainable match
   score — connect to send an opt-in request (nothing is active until accepted).
4. **Opportunity Radar** shows the same deterministic opportunities ranked and explained.
5. **Shared Missions** — join "Make knowledge reusable," submit a contribution, then switch to
   an admin/manager demo user to validate it (fixed, mission-defined XP, duplicate-safe).
6. **Stamp Passport** reflects the new XP and any newly-earned achievement stamps.
7. **Play & Learn** — answer a brain-spark quiz question for +5 XP and a shot at the Curious
   Mind / Brave Voice stamps.
8. **Ask DGS** — ask "What is the hybrid work policy?" and get a cited, Bedrock-phrased answer
   from the approved knowledge base (never an invented one).
9. **Engagement Insights** (admin/manager only) shows aggregate, privacy-conscious metrics —
   never an individual ranking.
10. **My Profile & Privacy** lets Ananya control what's discoverable and reset there.

All of the above persists in `app/agent/database/connect360.db` (gitignored; recreate anytime
with `uv run python -m database.seed`).

## Known limitations (by design, for a workshop prototype)

- Demo user/role switching replaces real auth — clearly labelled as such in the sidebar.
- Ask DGS retrieval is keyword matching over seeded documents, not a production RAG pipeline.
- Manager calendar slots are illustrative; real scheduling needs Outlook/calendar integration.
- Only Bedrock, AgentCore, Lambda, S3, DynamoDB, and SQLite are used, per workshop scope — no
  Cognito, API Gateway, RDS, SQS/SNS/EventBridge, or other services were introduced.
