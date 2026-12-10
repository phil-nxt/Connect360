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
