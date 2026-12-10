variable "project_name" {
  description = "Matches \"name\" in agentcore/agentcore.json"
  type        = string
  default     = "Connect360"
}

variable "target_name" {
  description = "Matches the deployment target name in agentcore/aws-targets.json"
  type        = string
  default     = "default"
}

variable "agent_data_bucket_name" {
  description = <<-EOT
    Name of the S3 bucket the already-deployed AgentCore Runtime persists connect360.db to
    (CDK-managed, see agentcore/cdk/lib/cdk-stack.ts's DataBucket — NOT aws_s3_bucket.data in
    this directory's s3.tf, which only exists for the "description of what's deployed"
    reference config and was never applied). Find it with:
      aws cloudformation list-stack-resources --stack-name AgentCore-Connect360-default \
        --query "StackResourceSummaries[?LogicalResourceId=='DataBucketE3889A50'].PhysicalResourceId" \
        --output text
    Set it in terraform.tfvars (gitignored) rather than hardcoding it here, since it's an
    account-specific physical ID, not something safe to commit.
  EOT
  type        = string
}
