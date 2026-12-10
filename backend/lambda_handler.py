"""Lambda Function URL entrypoint. Only used in the Lambda container build
(Dockerfile.lambda) — local dev and the App Runner build both run `uvicorn backend.main:app`
directly instead."""

from mangum import Mangum

from backend.main import app

handler = Mangum(app)
