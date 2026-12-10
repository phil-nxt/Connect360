terraform {
  required_version = ">= 1.9"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = ">= 6.0" # AWS::BedrockAgentCore::* resources only exist from v6.x
    }
    archive = {
      source  = "hashicorp/archive"
      version = ">= 2.4"
    }
  }
}

# No explicit region/profile here on purpose — resolved the same way the AgentCore CLI and
# boto3 do it: $AWS_REGION / $AWS_DEFAULT_REGION / `aws configure get region`, never hardcoded.
provider "aws" {}
