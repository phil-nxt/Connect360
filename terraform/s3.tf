# Data bucket: holds connect360.db so live writes survive Runtime cold starts/restarts
# instead of resetting to the deployed code's seeded snapshot (see app/agent/database/db.py).
resource "aws_s3_bucket" "data" {
  bucket_prefix = "agentcore-${lower(var.project_name)}-${var.target_name}-data-"
  force_destroy = true # workshop demo — mirrors the CDK stack's RemovalPolicy.DESTROY + autoDeleteObjects
}

# Profile media bucket: backs app/agent/services/media_storage.py's CONNECT360_MEDIA_BUCKET —
# employee-uploaded photos/videos, one prefix per employee (employees/<id>/<file>).
resource "aws_s3_bucket" "profile_media" {
  bucket_prefix = "agentcore-${lower(var.project_name)}-${var.target_name}-media-"
  force_destroy = true
}

# Code assets bucket: holds the zipped app/agent CodeZip the Runtime runs.
resource "aws_s3_bucket" "code_assets" {
  bucket_prefix = "agentcore-${lower(var.project_name)}-${var.target_name}-code-"
  force_destroy = true
}

data "archive_file" "agent_code" {
  type        = "zip"
  source_dir  = "${path.module}/../app/agent"
  output_path = "${path.module}/.build/agent.zip"
  excludes    = [".venv", "__pycache__", "connect360.db", ".gitignore"]
}

resource "aws_s3_object" "agent_code" {
  bucket = aws_s3_bucket.code_assets.id
  key    = "agent/${data.archive_file.agent_code.output_sha}.zip"
  source = data.archive_file.agent_code.output_path
  etag   = data.archive_file.agent_code.output_md5
}
