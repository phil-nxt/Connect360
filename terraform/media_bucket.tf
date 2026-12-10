# Profile media bucket: stores every employee's uploaded photos/videos from the Home
# feed and My Profile pages (see app/agent/services/media_storage.py). Each object lives
# under its own employee prefix — employees/<employee_id>/<stored_name> — so deleting a
# photo only ever removes that one object, never another employee's content.
resource "aws_s3_bucket" "profile_media" {
  bucket_prefix = "agentcore-${lower(var.project_name)}-${var.target_name}-media-"
  force_destroy = true # workshop demo — same policy as the data/code buckets in s3.tf
}

resource "aws_s3_bucket_public_access_block" "profile_media" {
  bucket                  = aws_s3_bucket.profile_media.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "profile_media" {
  bucket = aws_s3_bucket.profile_media.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "profile_media" {
  bucket = aws_s3_bucket.profile_media.id
  rule {
    id     = "abort-incomplete-multipart-uploads"
    status = "Enabled"
    abort_incomplete_multipart_upload {
      days_after_initiation = 1
    }
  }
}
