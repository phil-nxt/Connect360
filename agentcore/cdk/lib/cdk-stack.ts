import { AgentCoreApplication, type AgentCoreApplicationProps } from '@aws/agentcore-cdk';
import { RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';

export interface AgentCoreStackProps extends StackProps {
  /** Props for the AgentCore application, produced by transformAgentCoreJson from agentcore/agentcore.json. */
  application: AgentCoreApplicationProps;
}

/**
 * The stack the AgentCore CLI deploys. Everything declared in agentcore/agentcore.json is
 * created by the AgentCoreApplication construct. Add your own resources below it and wire
 * them to your runtimes and harnesses through the application's accessors.
 */
export class AgentCoreStack extends Stack {
  public readonly application: AgentCoreApplication;

  constructor(scope: Construct, id: string, props: AgentCoreStackProps) {
    super(scope, id, props);
    this.application = new AgentCoreApplication(this, 'Application', props.application);

    // Workshop demo bucket: holds connect360.db so live writes (connections, mission
    // contributions, quiz attempts, etc.) survive Runtime cold starts/restarts instead of
    // resetting to the CodeZip's seeded snapshot. Demo-only removal policy — destroy the
    // bucket and its one object along with the stack.
    const dataBucket = new s3.Bucket(this, 'DataBucket', {
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });
    const agent = this.application.runtime('agent');
    agent.grantReadWrite(dataBucket);
    agent.addEnvironmentVariable('CONNECT360_S3_BUCKET', dataBucket.bucketName);
    // The CodeZip's code directory is read-only at runtime — only /tmp is writable.
    agent.addEnvironmentVariable('CONNECT360_DB_PATH', '/tmp/connect360.db');
  }
}
