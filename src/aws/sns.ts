/**
 * Publish webhook fan-out notifications to SNS (optional integration).
 */

import * as AWS from "aws-sdk";
import { getConfig } from "../config";
import { log } from "../logging";

let snsClient: AWS.SNS | null = null;

function getSns(): AWS.SNS {
  if (snsClient === null) {
    const cfg = getConfig();
    snsClient = new AWS.SNS({
      region: cfg.awsRegion,
      httpOptions: { timeout: cfg.awsHttpTimeoutMs },
    });
  }
  return snsClient;
}

export interface PublishFanoutInput {
  topicArn: string;
  subject: string;
  message: string;
}

export async function publishFanout(
  input: PublishFanoutInput
): Promise<string | null> {
  const cfg = getConfig();
  if (!cfg.snsTopicArn && !input.topicArn) {
    log.debug("sns_skipped", { reason: "no_topic" });
    return null;
  }
  const arn = input.topicArn || cfg.snsTopicArn;
  if (!arn) {
    return null;
  }
  const sns = getSns();
  const subj =
    input.subject.length > 0 ? input.subject.slice(0, 100) : "webhook";
  const res = await sns
    .publish({
      TopicArn: arn,
      Subject: subj,
      Message: input.message,
    })
    .promise();
  const id = res.MessageId || null;
  log.info("sns_publish", { messageId: id || "" });
  return id;
}

export async function healthCheckSns(): Promise<boolean> {
  try {
    const cfg = getConfig();
    if (!cfg.snsTopicArn) {
      return true;
    }
    const sns = getSns();
    await sns.getTopicAttributes({ TopicArn: cfg.snsTopicArn }).promise();
    return true;
  } catch (e) {
    log.warn("sns_health_fail", {
      message: e instanceof Error ? e.message : String(e),
    });
    return false;
  }
}
