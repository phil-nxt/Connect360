data "aws_caller_identity" "current" {}

data "aws_region" "current" {}

locals {
  runtime_name = "${var.project_name}_${var.target_name}_agent"
  memory_name  = "${var.project_name}_${var.target_name}_agentMemory"
  account_id   = data.aws_caller_identity.current.account_id
  region       = data.aws_region.current.region
}
