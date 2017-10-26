/**
 * Long-poll SQS for cross-region or worker scaling (optional).
 */

import * as AWS from "aws-sdk";
import { getConfig } from "../config";
import { log } from "../logging";

let sqsClient: AWS.SQS | null = null;

function getSqs(): AWS.SQS {
  if (sqsClient === null) {
    const cfg = getConfig();
    sqsClient = new AWS.SQS({
      region: cfg.awsRegion,
      httpOptions: { timeout: cfg.awsHttpTimeoutMs },
    });
  }
  return sqsClient;
}

export interface ReceiveWorkMessage {
  body: string;
  receiptHandle: string;
}

export async function receiveOne(
  queueUrl: string,
  waitSeconds: number
): Promise<ReceiveWorkMessage | null> {
  const cfg = getConfig();
  const sqs = getSqs();
  const visibility = cfg.sqsVisibilityTimeoutSec;
  const res = await sqs
    .receiveMessage({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: cfg.sqsReceiveMaxMessages,
      WaitTimeSeconds: Math.min(20, Math.max(0, waitSeconds)),
      VisibilityTimeout: visibility,
    })
    .promise();
  const list = res.Messages || [];
  if (list.length > 1) {
    log.warn("sqs_receive_batch_partial", {
      returned: list.length,
      handled: 1,
    });
  }
  const msg = list[0];
  if (!msg || !msg.Body || !msg.ReceiptHandle) {
    return null;
  }
  return {
    body: msg.Body,
    receiptHandle: msg.ReceiptHandle,
  };
}

export async function deleteMessage(
  queueUrl: string,
  receiptHandle: string
): Promise<void> {
  const sqs = getSqs();
  await sqs
    .deleteMessage({
      QueueUrl: queueUrl,
      ReceiptHandle: receiptHandle,
    })
    .promise();
}

export async function approximateQueueDepth(
  queueUrl: string
): Promise<number | null> {
  try {
    const sqs = getSqs();
    const attrs = await sqs
      .getQueueAttributes({
        QueueUrl: queueUrl,
        AttributeNames: ["ApproximateNumberOfMessages"],
      })
      .promise();
    const raw =
      attrs.Attributes && attrs.Attributes.ApproximateNumberOfMessages;
    if (raw === undefined) {
      return null;
    }
    return parseInt(raw, 10);
  } catch (e) {
    log.warn("sqs_depth_fail", {
      message: e instanceof Error ? e.message : String(e),
    });
    return null;
  }
}

export function configuredQueueUrl(): string | null {
  return getConfig().sqsQueueUrl;
}
