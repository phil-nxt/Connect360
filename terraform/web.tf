# Combined FastAPI backend + React SPA (see ../Dockerfile), hosted on App Runner. No VPC: the
# app only talks to S3 and Bedrock, both reachable over the public AWS API endpoints App
# Runner already egresses to, so there's no private resource to justify the extra complexity.

data "aws_s3_bucket" "agent_data" {
  bucket = var.agent_data_bucket_name
}

resource "aws_ecr_repository" "web" {
  name                 = "${lower(var.project_name)}-${var.target_name}-web"
  image_tag_mutability = "MUTABLE"
  force_delete         = true # workshop demo
}

# --- Access role: lets App Runner's build/deploy pipeline pull the image from ECR ---

data "aws_iam_policy_document" "apprunner_access_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["build.apprunner.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "apprunner_access" {
  name_prefix        = "Connect360-apprunner-access-"
  assume_role_policy = data.aws_iam_policy_document.apprunner_access_trust.json
}

resource "aws_iam_role_policy_attachment" "apprunner_access_ecr" {
  role       = aws_iam_role.apprunner_access.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSAppRunnerServicePolicyForECRAccess"
}

# --- Instance role: what the running container itself is allowed to call ---

data "aws_iam_policy_document" "apprunner_instance_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["tasks.apprunner.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "apprunner_instance" {
  name_prefix        = "Connect360-apprunner-instance-"
  assume_role_policy = data.aws_iam_policy_document.apprunner_instance_trust.json
}

data "aws_iam_policy_document" "apprunner_instance_permissions" {
  # Same data bucket the AgentCore Runtime persists to — one shared source of truth
  # (app/agent/database/db.py is the exact module both processes import). Looked up by
  # name via data.aws_s3_bucket below, not a resource this config creates.
  statement {
    sid = "SharedDataBucket"
    actions = [
      "s3:Abort*", "s3:DeleteObject*", "s3:GetBucket*", "s3:GetObject*", "s3:List*",
      "s3:PutObject", "s3:PutObjectTagging",
    ]
    resources = [data.aws_s3_bucket.agent_data.arn, "${data.aws_s3_bucket.agent_data.arn}/*"]
  }

  statement {
    sid       = "ProfileMediaBucket"
    actions   = ["s3:DeleteObject*", "s3:GetBucket*", "s3:GetObject*", "s3:List*", "s3:PutObject"]
    resources = [aws_s3_bucket.profile_media.arn, "${aws_s3_bucket.profile_media.arn}/*"]
  }

  # backend/routers/narrate.py (score narration) + app/agent/services/embeddings.py (semantic
  # match signal) both call Bedrock directly.
  statement {
    sid       = "BedrockInvoke"
    actions   = ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"]
    resources = ["arn:aws:bedrock:*:${local.account_id}:inference-profile/*", "arn:aws:bedrock:*::foundation-model/*"]
  }
}

resource "aws_iam_role_policy" "apprunner_instance" {
  name   = "apprunner-instance-policy"
  role   = aws_iam_role.apprunner_instance.id
  policy = data.aws_iam_policy_document.apprunner_instance_permissions.json
}

resource "aws_apprunner_service" "web" {
  service_name = "${var.project_name}-${var.target_name}-web"

  source_configuration {
    auto_deployments_enabled = true

    authentication_configuration {
      access_role_arn = aws_iam_role.apprunner_access.arn
    }

    image_repository {
      image_identifier      = "${aws_ecr_repository.web.repository_url}:latest"
      image_repository_type = "ECR"

      image_configuration {
        port = "8000"

        runtime_environment_variables = {
          AWS_REGION = local.region
          # Code dir is writable on App Runner, unlike AgentCore Runtime — /tmp isn't
          # required, but used anyway to keep both deploy targets' behavior identical.
          CONNECT360_DB_PATH      = "/tmp/connect360.db"
          CONNECT360_S3_BUCKET    = data.aws_s3_bucket.agent_data.id
          CONNECT360_MEDIA_BUCKET = aws_s3_bucket.profile_media.id
        }
      }
    }
  }

  instance_configuration {
    instance_role_arn = aws_iam_role.apprunner_instance.arn
    cpu               = "1024"
    memory            = "2048"
  }

  health_check_configuration {
    protocol = "HTTP"
    path     = "/api/health"
  }

  depends_on = [aws_iam_role_policy_attachment.apprunner_access_ecr, aws_iam_role_policy.apprunner_instance]
}
