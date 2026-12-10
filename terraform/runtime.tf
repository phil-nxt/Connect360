resource "aws_bedrockagentcore_agent_runtime" "agent" {
  agent_runtime_name = local.runtime_name
  role_arn           = aws_iam_role.runtime.arn
  description        = "AgentCore Runtime: ${local.runtime_name}"

  agent_runtime_artifact {
    code_configuration {
      runtime     = "PYTHON_3_14"
      entry_point = ["opentelemetry-instrument", "main.py"]

      code {
        s3 {
          bucket = aws_s3_bucket.code_assets.id
          prefix = aws_s3_object.agent_code.key
        }
      }
    }
  }

  network_configuration {
    network_mode = "PUBLIC"
  }

  protocol_configuration {
    server_protocol = "HTTP"
  }

  lifecycle_configuration = [{
    idle_runtime_session_timeout = 900
    max_lifetime                 = 28800
  }]

  environment_variables = {
    # See app/agent/database/db.py — the Runtime's code directory is read-only, only /tmp is
    # writable, and S3 is what makes writes survive cold starts/restarts.
    CONNECT360_DB_PATH     = "/tmp/connect360.db"
    CONNECT360_S3_BUCKET   = aws_s3_bucket.data.id
    MEMORY_AGENTMEMORY_ARN = aws_bedrockagentcore_memory.agent.arn
    MEMORY_AGENTMEMORY_ID  = aws_bedrockagentcore_memory.agent.id
  }

  depends_on = [aws_iam_role_policy.runtime]
}
