# Actual deployed path for the combined FastAPI+SPA app — see the comment at the bottom of
# web.tf for why this replaced an App Runner attempt. Public URL, no auth: anyone who opens
# it lands straight on the app (its own Login page, reused as-is, gates access from there).

data "aws_iam_policy_document" "web_lambda_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "web_lambda" {
  name_prefix        = "Connect360-web-lambda-"
  assume_role_policy = data.aws_iam_policy_document.web_lambda_trust.json
}

resource "aws_iam_role_policy_attachment" "web_lambda_basic_execution" {
  role       = aws_iam_role.web_lambda.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_iam_role_policy" "web_lambda" {
  name   = "web-lambda-policy"
  role   = aws_iam_role.web_lambda.id
  policy = data.aws_iam_policy_document.apprunner_instance_permissions.json # same S3 + Bedrock access shape
}

resource "aws_lambda_function" "web" {
  function_name = "${var.project_name}-${var.target_name}-web"
  role          = aws_iam_role.web_lambda.arn
  package_type  = "Image"
  image_uri     = "${aws_ecr_repository.web.repository_url}:lambda"
  timeout       = 29 # Function URL's own hard cap is 30s
  memory_size   = 1024
  architectures = ["arm64"]

  environment {
    variables = {
      # AWS_REGION is set automatically by the Lambda runtime — can't be user-provided.
      CONNECT360_DB_PATH      = "/tmp/connect360.db"
      CONNECT360_S3_BUCKET    = data.aws_s3_bucket.agent_data.id
      CONNECT360_MEDIA_BUCKET = aws_s3_bucket.profile_media.id
      # Only /tmp is writable in Lambda's image filesystem — seed.py's demo media writes to
      # this dir on cold start (real uploads go straight to CONNECT360_MEDIA_BUCKET above).
      CONNECT360_MEDIA_DIR = "/tmp/media_uploads"
    }
  }

  depends_on = [aws_iam_role_policy_attachment.web_lambda_basic_execution, aws_iam_role_policy.web_lambda]
}

resource "aws_lambda_function_url" "web" {
  function_name      = aws_lambda_function.web.function_name
  authorization_type = "NONE" # public — "should open with that domain link when anyone opens it"
}

resource "aws_lambda_permission" "web_public_url" {
  statement_id           = "AllowPublicFunctionUrlInvoke"
  action                 = "lambda:InvokeFunctionUrl"
  function_name          = aws_lambda_function.web.function_name
  principal              = "*"
  function_url_auth_type = "NONE"
}
