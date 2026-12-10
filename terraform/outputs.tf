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

output "web_url" {
  description = "The one public domain that opens straight to the app for anyone"
  value       = "https://${aws_apprunner_service.web.service_url}"
}

output "ecr_repository_url" {
  value = aws_ecr_repository.web.repository_url
}
