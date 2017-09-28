/**
 * Minimal structured logging without external deps (Node 8 compatible).
 */

import { getConfig, LogLevelName } from "./config";

export type LogLevel = LogLevelName;

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function minLevel(): LogLevel {
  try {
    return getConfig().logLevel;
  } catch {
    return "debug";
  }
}

function shouldEmit(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[minLevel()];
}

export interface LogFields {
  [key: string]: string | number | boolean | undefined;
}

export function redactSensitiveLogFields(
  fields?: LogFields
): LogFields | undefined {
  if (!fields) {
    return undefined;
  }
  const out: LogFields = {};
  Object.keys(fields).forEach((k) => {
    const lower = k.toLowerCase();
    if (
      lower.indexOf("secret") >= 0 ||
      lower.indexOf("token") >= 0 ||
      lower.indexOf("password") >= 0 ||
      lower.indexOf("authorization") >= 0
    ) {
      out[k] = "[redacted]";
    } else {
      out[k] = fields[k];
    }
  });
  return out;
}

function formatLine(
  level: LogLevel,
  msg: string,
  fields?: LogFields
): string {
  const ts = new Date().toISOString();
  const base = { ts, level, msg };
  const safe = redactSensitiveLogFields(fields);
  const merged = safe ? { ...base, ...safe } : base;
  return JSON.stringify(merged);
}

export function currentMinLogLevel(): LogLevel {
  return minLevel();
}

export function isLevelEnabled(candidate: LogLevel): boolean {
  return LEVEL_ORDER[candidate] >= LEVEL_ORDER[minLevel()];
}

export function describeLogThreshold(): string {
  try {
    return `min=${minLevel()}`;
  } catch {
    return "min=debug";
  }
}

export const log = {
  debug(msg: string, fields?: LogFields): void {
    if (shouldEmit("debug")) {
      // eslint-disable-next-line no-console
      console.log(formatLine("debug", msg, fields));
    }
  },
  info(msg: string, fields?: LogFields): void {
    if (shouldEmit("info")) {
      // eslint-disable-next-line no-console
      console.log(formatLine("info", msg, fields));
    }
  },
  warn(msg: string, fields?: LogFields): void {
    if (shouldEmit("warn")) {
      // eslint-disable-next-line no-console
      console.warn(formatLine("warn", msg, fields));
    }
  },
  error(msg: string, fields?: LogFields): void {
    if (shouldEmit("error")) {
      // eslint-disable-next-line no-console
      console.error(formatLine("error", msg, fields));
    }
  },
};
