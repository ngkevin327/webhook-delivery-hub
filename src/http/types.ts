/**
 * Outbound HTTP contract for webhook POST attempts.
 */

export interface OutboundRequest {
  url: string;
  method: "POST";
  headers: Record<string, string>;
  body: string;
  timeoutMs: number;
}

export interface OutboundResponse {
  statusCode: number | null;
  headers: Record<string, string>;
  bodySnippet: string;
  bytesSent: number;
  elapsedMs: number;
  errorMessage: string | null;
}

export function truncateBody(raw: string, maxChars: number): string {
  if (raw.length <= maxChars) {
    return raw;
  }
  return `${raw.slice(0, maxChars)}…`;
}
