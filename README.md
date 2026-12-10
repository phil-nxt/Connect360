# Connect360 — Discover · Connect · Grow

An AI-powered employee experience platform for Dentsu: a FastAPI backend wrapping a deterministic
Python business layer, a React frontend, and an Amazon Bedrock AgentCore (Strands) agent for
AI reasoning/narration. This is a workshop/demo build — see "Known limitations" before treating
anything here as production.

## Architecture

```
Connect360/
├── backend/                  # FastAPI app — REST endpoints wrapping the agent's own code
│   ├── main.py                 # App wiring, CORS, startup DB init
│   ├── deps.py                 # sys.path setup into app/agent + demo DB bootstrap
│   └── routers/                 # employees, connections, communities, missions, play,
│                                  knowledge, insights, narrate — one module per domain
│
├── frontend-react/            # Vite + React + TypeScript SPA (replaces the earlier Streamlit UI)
│   └── src/
│       ├── api.ts, types.ts      # typed fetch client
│       ├── context/               # current "logged in" demo employee + role switcher
│       ├── components/            # Sidebar, Topbar, CheckinDialog, shared widgets
│       └── pages/                  # one component per nav module (10 total)
│
└── app/agent/                 # The AgentCore CodeZip deployment unit (Strands agent)
    ├── main.py                  # Agent entrypoint — wires all 17 tools + system prompt
    ├── database/                 # schema.sql (25 tables), db.py, seed.py (Ananya Jay demo data)
    ├── repositories/              # One repository per domain area (pure SQL, no business logic)
    ├── services/                   # Deterministic business logic: scoring, matching,
    │                                 recommendation, gamification, analytics
    └── tools/                      # 6 Strands @tool-decorated modules the agent calls
```

**Why does the backend import from `app/agent`?** `app/agent` is the unit AgentCore deploys as a
CodeZip — it owns `database/`, `repositories/`, `services/`, and `tools/`. The FastAPI backend
(`backend/`) is a separate, local-only process; it adds `app/agent` to `sys.path` and calls the
same repository/service/tool functions directly (no HTTP hop to the agent) for low-latency reads
and writes. `tools/_compat.py` lets the tool modules import cleanly whether or not `strands` is
installed, since only the AgentCore deploy environment needs it.

### Request flow, local dev vs. deployed

```mermaid
flowchart LR
    subgraph Local dev
        User1[Browser] --> React[React SPA :5173]
        React --> FastAPI[FastAPI backend :8000]
        FastAPI --> Svc1[repositories / services]
        Admin[Admin console\nadmin_cli.py] --> Svc1
        Svc1 --> SQLite1[(connect360.db\nlocal file)]
        FastAPI -. narrate only .-> Bedrock1[Bedrock Converse]
    end

    subgraph Deployed on AWS
        User2[Any caller] --> Runtime[AgentCore Runtime\nStrands agent]
        Runtime --> Tools[tools/ -> services/ -> repositories/]
        Tools --> SQLite2[(connect360.db\n/tmp, per container)]
        SQLite2 <-->|pull on cold start\npush after writes| S3[(S3 bucket\nCONNECT360_S3_BUCKET)]
        Admin -.->|pull / sql / import-csv / push| S3
        Runtime --> Memory[AgentCore Memory\nsemantic + episodic]
        Runtime -->|narrate tool output| Bedrock2[Bedrock\nclaude-sonnet-5-5]
    end
```

Both halves run the exact same deterministic business logic (`services/scoring.py`,
`matching.py`, `gamification.py`, …) — Bedrock only narrates numbers those modules already
computed, it never invents them. Locally there's one SQLite file; deployed, the Runtime's own
filesystem is read-only outside `/tmp`, so `database/db.py` downloads the DB from S3 on first use
per container and re-uploads it after any write — that's what lets the admin console
(`admin_cli.py`) insert or bulk-import records from a terminal and have the next chat invocation
see them, or vice versa.

## Why Bedrock never computes a score

Every match percentage, XP amount, and achievement-eligibility check is deterministic Python in
`services/scoring.py`, `services/matching.py`, and `services/gamification.py`. Bedrock is used in
two places only:
1. **The Strands agent** (`app/agent/main.py`) — narrates tool outputs conversationally; its
   system prompt explicitly forbids recomputing a number.
2. **`backend/routers/narrate.py`** — turns already-computed `why` reasons into a warm sentence
   for the React UI. If Bedrock is unreachable, it falls back to the raw reasons list, so the UI
   still works without AWS credentials.

## Setup

Prerequisites: Python 3.12, [uv](https://docs.astral.sh/uv/), Node.js 22 (via nvm), AWS
credentials with Bedrock access, region read from `$AWS_REGION`.

```bash
# Seed the demo database (resets it)
cd app/agent
uv run python -m database.seed
cd ../..

# Run the FastAPI backend
uv sync
uv run uvicorn backend.main:app --host 127.0.0.1 --port 8000
# Open $WORKSHOP_URL/app/8000/api/health to sanity-check

# In another terminal: run the React frontend
cd frontend-react
npm install   # first time only
npm run dev
# Open $WORKSHOP_URL/app/5173/
```

### Why nginx needs a dedicated rule for port 5173

The workshop's nginx proxy normally strips the `/app/<port>/` prefix before forwarding to an app
(so most apps can be built with no path-prefix awareness at all). A single-page app built with
Vite needs the opposite: its `base` config must match the externally-visible prefix so that
asset URLs resolve correctly, which requires nginx to preserve, not strip, that prefix for this
one port. `/etc/nginx/conf.d/code-editor.conf` has a dedicated
`location ^~ /app/5173/ { proxy_pass http://127.0.0.1:5173; }` block (no URI on `proxy_pass`, so
nginx forwards the full original request path unchanged) ahead of the generic stripping rule.
`vite.config.ts`'s `base: '/app/5173/'` and `frontend-react/src/api.ts`'s use of
`import.meta.env.BASE_URL` both depend on this.

### Running the Strands agent (optional — for direct agent interaction, not required for the UI)

```bash
cd app/agent
agentcore dev --port 8091
# curl -X POST http://127.0.0.1:8091/invocations -d '{"prompt": "Find Ananya a mentor and explain why."}'
```

### Deploying the agent

```bash
cd app/agent
agentcore deploy
agentcore invoke "Find Ananya a mentor and explain why."
```

The FastAPI backend and React frontend are not deployed by AgentCore — they are a local demo UI.
For a stakeholder-shareable UI, point `backend/deps.py`'s database path at the same SQLite file,
or swap the direct function calls in `backend/routers/*.py` for calls to the deployed agent's
`/invocations` endpoint via `boto3.client("bedrock-agentcore")`.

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
8. **Ask DGS** — ask "What is the hybrid work policy?" and get a cited answer from the approved
   knowledge base (never an invented one).
9. **Engagement Insights** (admin/manager only) shows aggregate, privacy-conscious metrics —
   never an individual ranking.
10. **My Profile & Privacy** lets Ananya control what's discoverable and reset there.

All of the above persists in `app/agent/database/connect360.db` (gitignored; recreate anytime
with `uv run python -m database.seed`).

## Known limitations (by design, for a workshop prototype)

- Demo user/role switching (React sidebar select) replaces real auth — clearly labelled as such.
- Ask DGS retrieval is keyword matching over seeded documents, not a production RAG pipeline.
- Manager calendar slots are illustrative; real scheduling needs Outlook/calendar integration.
- Only Bedrock, AgentCore, Lambda, S3, DynamoDB, and SQLite are used, per workshop scope — no
  Cognito, API Gateway, RDS, SQS/SNS/EventBridge, or other services were introduced.
- The React app talks to the FastAPI backend directly (not through the deployed AgentCore
  runtime) for local-demo speed; see "Deploying the agent" above for the production path.
