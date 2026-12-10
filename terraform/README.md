# Terraform (reference) — what's actually deployed in AWS

This directory is a **Terraform description of the resources the AgentCore CLI's CDK deploy
already created** (`agentcore deploy`, from `agentcore/cdk/`). It is not wired into any
workflow and is not a replacement for that deploy path — treat it as documentation you can
also `plan`/`apply`, written by inspecting the live stack `AgentCore-Connect360-default` with
`aws cloudformation list-stack-resources` and reading back each resource's actual config.

## What's deployed in AWS right now

| Resource | Terraform resource | What it's for |
|---|---|---|
| AgentCore Runtime | `aws_bedrockagentcore_agent_runtime.agent` | Hosts the Strands agent (`app/agent`) as an HTTP service. CodeZip build, Python 3.14, ARM64, network mode `PUBLIC`. |
| AgentCore Memory | `aws_bedrockagentcore_memory.agent` | Semantic (`/users/{actorId}/facts`) + episodic (`/episodes/{actorId}/{sessionId}`, with reflection) strategies. |
| Runtime execution role | `aws_iam_role.runtime` + `aws_iam_role_policy.runtime` | Logs, X-Ray, CloudWatch metrics, Bedrock `InvokeModel`, Memory read/write scoped to this agent's namespaces, and read/write on the data bucket. |
| Memory execution role | `aws_iam_role.memory` | Trust policy only — the real deployed role carries no additional policy either. |
| Data bucket | `aws_s3_bucket.data` | Backs `app/agent/database/db.py`'s S3-synced SQLite file — the thing that makes connections/contributions/quiz attempts survive a Runtime cold start instead of resetting to the seeded snapshot. |
| Code assets bucket + object | `aws_s3_bucket.code_assets` / `aws_s3_object.agent_code` | Where the zipped `app/agent` CodeZip the Runtime boots from lives (CDK uses its own bootstrap bucket for this; Terraform gets its own since it doesn't assume a CDK bootstrap stack exists). |

Everything else CDK created (`AWS::CDK::Metadata`, the `Custom::S3AutoDeleteObjects` Lambda +
its role) is CDK's own bookkeeping for the `RemovalPolicy.DESTROY` + `autoDeleteObjects: true`
behavior on the bucket — Terraform gets the same end result for free via `force_destroy = true`
on `aws_s3_bucket`, no equivalent resources needed.

## This was validated, not applied

```bash
terraform init
terraform validate   # Success
terraform plan        # 10 to add, 0 to change, 0 to destroy — matches the live inventory exactly
```

`terraform apply` was **not** run. Applying as-is would create a **second, parallel** Runtime +
Memory + data bucket alongside the ones the CDK deploy already manages — same shape, different
physical resources, and nothing would import/reuse what's already there. Before applying,
decide one of:

1. **Import the existing resources** into this state instead of creating new ones:
   ```bash
   terraform import aws_bedrockagentcore_agent_runtime.agent Connect360_default_agent-MDKhs6ATAj
   terraform import aws_bedrockagentcore_memory.agent Connect360_default_agentMemory-T3pYd62v5r
   terraform import aws_s3_bucket.data agentcore-connect360-default-databuckete3889a50-xkmitgnqh7xc
   # ...and the IAM roles — then `terraform plan` and reconcile any drift it reports.
   ```
2. **Stop managing this with CDK** and let Terraform own it going forward (remove the CDK stack
   first, or you'll have two tools fighting over the same AWS account).
3. **Keep this as documentation only** and continue deploying with `agentcore deploy` — that's
   the state this repo is in today.

## Known gaps vs. the CDK deploy

- CDK's `agentcore deploy` also builds and manages `agentcore/.cli/deployed-state.json`
  (the binding between this project and the target account/stack) — Terraform state (`.tfstate`,
  gitignored here) is the equivalent, but the two aren't linked to each other.
- The CDK deploy enables CloudWatch Transaction Search as part of its CLI flow; that's not
  reproduced here.
- `aws_bedrockagentcore_agent_runtime_endpoint` (versioned/aliased endpoints, used for
  canary deploys — see `aws-agents:agents-deploy`'s versioning reference) isn't modeled; this
  config always points at the runtime's latest revision.
