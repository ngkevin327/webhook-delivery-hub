/**
 * Clamp outbound webhook HTTP socket timeouts to configured bounds.
 *
 * Callers may pass per-delivery deadlines; this keeps the socket-level timeout
 * within operator-tuned min/max so hung TCP connects cannot wedge workers.
 */

/**
 * Returns a timeout in milliseconds suitable for `http.request` / `https.request`.
 * Non-finite or non-positive inputs fall back to `minMs`.
 */
export function clampOutboundTimeoutMs(
  requestedMs: number,
  minMs: number,
  maxMs: number
): number {
  if (!Number.isFinite(requestedMs) || requestedMs <= 0) {
    return minMs;
  }
  const floor = Math.max(minMs, 1);
  const cap = Math.max(maxMs, floor);
  const n = Math.floor(requestedMs);
  if (n < floor) {
    return floor;
  }
  if (n > cap) {
    return cap;
  }
  return n;
}
