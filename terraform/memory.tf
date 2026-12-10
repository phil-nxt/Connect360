# Matches agentcore/agentcore.json's "memories" block exactly: one SEMANTIC strategy (long-term
# per-user facts) and one EPISODIC strategy (per-session history with reflection).
resource "aws_bedrockagentcore_memory" "agent" {
  name                      = local.memory_name
  event_expiry_duration     = 30
  memory_execution_role_arn = aws_iam_role.memory.arn
}

resource "aws_bedrockagentcore_memory_strategy" "semantic" {
  memory_id           = aws_bedrockagentcore_memory.agent.id
  name                = "agentMemory_Semantic"
  type                = "SEMANTIC"
  namespace_templates = ["/users/{actorId}/facts"]
}

resource "aws_bedrockagentcore_memory_strategy" "episodic" {
  memory_id           = aws_bedrockagentcore_memory.agent.id
  name                = "agentMemory_Episodic"
  type                = "EPISODIC"
  namespace_templates = ["/episodes/{actorId}/{sessionId}"]

  reflection_configuration {
    namespace_templates = ["/episodes/{actorId}"]
  }
}
