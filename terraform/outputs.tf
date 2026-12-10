output "agent_runtime_arn" {
  value = aws_bedrockagentcore_agent_runtime.agent.agent_runtime_arn
}

output "memory_arn" {
  value = aws_bedrockagentcore_memory.agent.arn
}

output "data_bucket_name" {
  value = aws_s3_bucket.data.id
}

output "profile_media_bucket_name" {
  value = aws_s3_bucket.profile_media.id
}
