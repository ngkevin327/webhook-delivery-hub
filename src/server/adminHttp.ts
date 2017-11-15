/**
 * Minimal admin HTTP surface (health + metrics) without Express.
 */

import * as http from "http";
import { URL } from "url";
import { handleGetV1DeadLetters } from "../api/deadLettersList";
import { handleGetV1Deliveries } from "../api/deliveriesList";
import { handlePostV1Events } from "../api/eventIngress";
import { getConfig } from "../config";
import { collectHealth, formatHealthReport } from "../health";
import {
  attachRequestIdHeader,
  getOrCreateRequestId,
  summarizeIncoming,
} from "../http/requestId";
import {
  formatPrometheusText,
  snapshotJson,
} from "../metrics/counters";
import { log } from "../logging";

export interface AdminServerHandle {
  readonly port: number;
  close(): Promise<void>;
}

function sendJson(
  res: http.ServerResponse,
  status: number,
  body: object
): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload, "utf8"),
  });
  res.end(payload);
}

function sendText(
  res: http.ServerResponse,
  status: number,
  body: string,
  contentType: string
): void {
  res.writeHead(status, {
    "Content-Type": contentType,
    "Content-Length": Buffer.byteLength(body, "utf8"),
  });
  res.end(body);
}

export function startAdminServer(
  portOverride?: number
): Promise<AdminServerHandle> {
  const cfg = getConfig();
  const port = portOverride !== undefined ? portOverride : cfg.port;

  const server = http.createServer((req, res) => {
    const rid = getOrCreateRequestId(req);
    attachRequestIdHeader(res, rid);
    log.info("http_request", {
      rid,
      line: summarizeIncoming(req),
    });
    if (!req.url || !req.method) {
      sendJson(res, 400, { error: "bad_request" });
      return;
    }
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (req.method === "GET" && url.pathname === "/health") {
      collectHealth()
        .then((h) => {
          const text = formatHealthReport(h);
          sendText(res, h.ok ? 200 : 503, text, "text/plain; charset=utf-8");
        })
        .catch((e: Error) => {
          sendJson(res, 500, { error: e.message });
        });
      return;
    }
    if (req.method === "GET" && url.pathname === "/metrics") {
      const body = formatPrometheusText();
      sendText(res, 200, body, "text/plain; charset=utf-8");
      return;
    }
    if (req.method === "GET" && url.pathname === "/debug/counters") {
      const body = snapshotJson();
      sendText(res, 200, body, "application/json; charset=utf-8");
      return;
    }
    if (req.method === "GET" && url.pathname === "/") {
      sendJson(res, 200, {
        service: "reliable-webhooks",
        endpoints: [
          "/health",
          "/metrics",
          "GET /v1/deliveries",
          "GET /v1/dead-letters",
          "POST /v1/events",
        ],
      });
      return;
    }
    if (req.method === "GET" && url.pathname === "/v1/dead-letters") {
      handleGetV1DeadLetters(req, res, url.search).catch((e: Error) => {
        sendJson(res, 500, { error: e.message });
      });
      return;
    }
    if (req.method === "GET" && url.pathname === "/v1/deliveries") {
      handleGetV1Deliveries(req, res, url.search).catch((e: Error) => {
        sendJson(res, 500, { error: e.message });
      });
      return;
    }
    if (req.method === "POST" && url.pathname === "/v1/events") {
      handlePostV1Events(req, res).catch((e: Error) => {
        sendJson(res, 500, { error: e.message });
      });
      return;
    }
    sendJson(res, 404, { error: "not_found" });
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, () => {
      log.info("admin_listen", { port });
      resolve({
        port,
        close: () =>
          new Promise((res, rej) => {
            server.close((err) => (err ? rej(err) : res()));
          }),
      });
    });
  });
}
