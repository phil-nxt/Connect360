# Combined backend+frontend image for App Runner: FastAPI serves both the REST API
# (under /api/*) and the built React SPA (everything else), so the whole app is reachable
# at one public URL with no CORS hop between them.

FROM node:22-slim AS frontend-build
WORKDIR /src/frontend-react
COPY frontend-react/package.json frontend-react/package-lock.json ./
RUN npm ci
COPY frontend-react/ ./
# Override vite.config.ts's workshop-only "/app/5173/" base — there's no path prefix on the
# App Runner URL.
RUN npm run build -- --base=/

FROM python:3.12-slim AS runtime
WORKDIR /app
ENV PYTHONUNBUFFERED=1 \
    CONNECT360_DB_PATH=/tmp/connect360.db

RUN pip install --no-cache-dir \
    "fastapi>=0.115" "uvicorn[standard]>=0.30" "boto3>=1.34" "pydantic>=2.8" \
    "python-multipart>=0.0.9" "httpx>=0.27"

COPY backend/ ./backend/
COPY app/agent/ ./app/agent/
COPY --from=frontend-build /src/frontend-react/dist ./frontend-react/dist

EXPOSE 8000
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
