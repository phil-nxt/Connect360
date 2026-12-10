# --- Runtime execution role (mirrors the real policy pulled from the deployed CDK stack) ---

data "aws_iam_policy_document" "runtime_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["bedrock-agentcore.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [local.account_id]
    }
    condition {
      test     = "ArnLike"
      variable = "aws:SourceArn"
      values   = ["arn:aws:bedrock-agentcore:${local.region}:${local.account_id}:runtime/${local.runtime_name}*"]
    }
  }
}

resource "aws_iam_role" "runtime" {
  name_prefix        = "Connect360-agent-runtime-"
  assume_role_policy = data.aws_iam_policy_document.runtime_trust.json
}

data "aws_iam_policy_document" "runtime_permissions" {
  statement {
    sid       = "LogGroupAccess"
    actions   = ["logs:CreateLogGroup", "logs:DescribeLogStreams"]
    resources = ["arn:aws:logs:${local.region}:${local.account_id}:log-group:/aws/bedrock-agentcore/runtimes/*"]
  }

  statement {
    sid       = "DescribeLogGroups"
    actions   = ["logs:DescribeLogGroups"]
    resources = ["arn:aws:logs:${local.region}:${local.account_id}:log-group:*"]
  }

  statement {
    sid = "LogStreamAccess"
    actions = [
      "logs:CreateLogStream",
      "logs:PutLogEvents",
      "logs:FilterLogEvents",
      "logs:GetLogEvents",
      "logs:PutResourcePolicy",
    ]
    resources = [
      "arn:aws:logs:${local.region}:${local.account_id}:log-group:/aws/bedrock-agentcore/runtimes/*:log-stream:*",
      "arn:aws:logs:${local.region}:${local.account_id}:log-group:/aws/bedrock-agentcore/runtimes/*",
    ]
  }

  statement {
    sid       = "XRayAccess"
    actions   = ["xray:GetSamplingRules", "xray:GetSamplingTargets", "xray:PutTelemetryRecords", "xray:PutTraceSegments"]
    resources = ["*"]
  }

  statement {
    sid       = "CloudWatchMetrics"
    actions   = ["cloudwatch:PutMetricData"]
    resources = ["*"]

    condition {
      test     = "StringEquals"
      variable = "cloudwatch:namespace"
      values   = ["bedrock-agentcore"]
    }
  }

  statement {
    sid = "GetAgentAccessToken"
    actions = [
      "bedrock-agentcore:GetWorkloadAccessToken",
      "bedrock-agentcore:GetWorkloadAccessTokenForJWT",
      "bedrock-agentcore:GetWorkloadAccessTokenForUserId",
    ]
    resources = [
      "arn:aws:bedrock-agentcore:${local.region}:${local.account_id}:workload-identity-directory/default",
      "arn:aws:bedrock-agentcore:${local.region}:${local.account_id}:workload-identity-directory/default/workload-identity/*",
    ]
  }

  statement {
    actions   = ["bedrock:CountTokens", "bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"]
    resources = ["arn:aws:bedrock:*:${local.account_id}:inference-profile/*", "arn:aws:bedrock:*::foundation-model/*"]
  }

  statement {
    actions = [
      "bedrock-agentcore:GetConfigurationBundle",
      "bedrock-agentcore:GetConfigurationBundleVersion",
      "bedrock-agentcore:ListConfigurationBundleVersions",
      "bedrock-agentcore:ListConfigurationBundles",
    ]
    resources = ["arn:aws:bedrock-agentcore:${local.region}:${local.account_id}:configuration-bundle/*"]
  }

  # Memory read access, scoped to the strategy namespaces this agent actually uses
  # (see app/agent/main.py -> memory/session.py).
  statement {
    actions   = ["bedrock-agentcore:ListMemoryRecords", "bedrock-agentcore:RetrieveMemoryRecords"]
    resources = [aws_bedrockagentcore_memory.agent.arn]

    condition {
      test     = "StringLike"
      variable = "bedrock-agentcore:namespace"
      values   = ["/users/*/facts", "/episodes/*/*"]
    }
  }
  statement {
    actions   = ["bedrock-agentcore:ListMemoryRecords", "bedrock-agentcore:RetrieveMemoryRecords"]
    resources = [aws_bedrockagentcore_memory.agent.arn]

    condition {
      test     = "StringLike"
      variable = "bedrock-agentcore:namespacePath"
      values   = ["/users/*/facts", "/episodes/*/*"]
    }
  }

  statement {
    actions = [
      "bedrock-agentcore:CreateEvent",
      "bedrock-agentcore:DeleteEvent",
      "bedrock-agentcore:DeleteMemoryRecord",
      "bedrock-agentcore:GetEvent",
      "bedrock-agentcore:GetMemory",
      "bedrock-agentcore:GetMemoryRecord",
      "bedrock-agentcore:ListActors",
      "bedrock-agentcore:ListEvents",
      "bedrock-agentcore:ListSessions",
    ]
    resources = [aws_bedrockagentcore_memory.agent.arn]
  }

  # Read/write the persistence bucket (see app/agent/database/db.py's sync_from_s3/sync_to_s3).
  statement {
    actions = [
      "s3:Abort*", "s3:DeleteObject*", "s3:GetBucket*", "s3:GetObject*", "s3:List*",
      "s3:PutObject", "s3:PutObjectLegalHold", "s3:PutObjectRetention", "s3:PutObjectTagging", "s3:PutObjectVersionTagging",
    ]
    resources = [aws_s3_bucket.data.arn, "${aws_s3_bucket.data.arn}/*"]
  }

  # Read-only on the code assets bucket — the Runtime only needs to fetch its own CodeZip.
  statement {
    actions   = ["s3:GetBucket*", "s3:GetObject*", "s3:List*"]
    resources = [aws_s3_bucket.code_assets.arn, "${aws_s3_bucket.code_assets.arn}/*"]
  }
}

resource "aws_iam_role_policy" "runtime" {
  name   = "runtime-execution-policy"
  role   = aws_iam_role.runtime.id
  policy = data.aws_iam_policy_document.runtime_permissions.json
}

# --- Memory execution role ---
# The deployed stack's equivalent role carries no inline/managed policy of its own — AgentCore
# Memory's extraction/reflection jobs are authorized some other way. Replicated as-is.

data "aws_iam_policy_document" "memory_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["bedrock-agentcore.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [local.account_id]
    }
    condition {
      test     = "ArnLike"
      variable = "aws:SourceArn"
      values   = ["arn:aws:bedrock-agentcore:${local.region}:${local.account_id}:memory/${local.memory_name}*"]
    }
  }
}

resource "aws_iam_role" "memory" {
  name_prefix        = "Connect360-agent-memory-"
  assume_role_policy = data.aws_iam_policy_document.memory_trust.json
}
