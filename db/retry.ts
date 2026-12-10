// Retry helper for transient database failures (Neon HTTP cold starts,
// pooler/network blips). Only wrap idempotent reads with this — never writes,
// since a lost response does not mean the write never happened.

const TRANSIENT_MESSAGE_PATTERNS = [
  "fetch failed",
  "network",
  "socket",
  "econnreset",
  "etimedout",
  "eai_again",
  "enotfound",
  "epipe",
  "connection terminated",
  "connection closed",
  "connection reset",
  "connection refused",
  "timed out",
  "timeout",
  "temporarily unavailable",
  "service unavailable",
  "bad gateway",
  "gateway timeout",
  "too many connections",
  "endpoint is suspended",
  "server is closed",
  "fetcherror",
  "und_err",
];

// SQLSTATEs that are transient even though they come from Postgres itself:
// 08xxx connection exceptions, 53xxx insufficient resources (incl. 53300
// too_many_connections), 55P03 lock_not_available, 57P03 cannot_connect_now.
function isTransientSqlState(code: string): boolean {
  return (
    code.startsWith("08") ||
    code.startsWith("53") ||
    code === "55P03" ||
    code === "57P03"
  );
}

type ErrorShape = {
  message?: unknown;
  name?: unknown;
  code?: unknown;
  status?: unknown;
  cause?: unknown;
};

function collectErrorInfo(error: unknown, seen = new Set<object>()): string {
  if (!error || typeof error !== "object" || seen.has(error as object)) {
    return typeof error === "string" ? error : "";
  }
  seen.add(error as object);
  const shape = error as ErrorShape;
  const parts = [
    typeof shape.message === "string" ? shape.message : "",
    typeof shape.name === "string" ? shape.name : "",
    typeof shape.code === "string" || typeof shape.code === "number"
      ? String(shape.code)
      : "",
  ];
  if (shape.cause) parts.push(collectErrorInfo(shape.cause, seen));
  return parts.join(" ").toLowerCase();
}

function extractSqlStateAndStatus(error: unknown): {
  sqlState?: string;
  status?: number;
} {
  let current: unknown = error;
  const seen = new Set<object>();
  while (current && typeof current === "object" && !seen.has(current as object)) {
    seen.add(current as object);
    const shape = current as ErrorShape;
    const code =
      typeof shape.code === "string"
        ? shape.code
        : typeof shape.code === "number"
          ? String(shape.code)
          : undefined;
    const status =
      typeof shape.status === "number" ? shape.status : undefined;
    if (code || status) return { sqlState: code, status };
    current = shape.cause;
  }
  return {};
}

// Human-readable cause chain ("outer <- inner <- root cause") for logging.
// Drizzle's top-level message is only "Failed query: select …"; the
// actionable reason (fetch failed, endpoint suspended, …) is in .cause.
function formatErrorChain(error: unknown): string {
  const messages: string[] = [];
  let current: unknown = error;
  const seen = new Set<object>();
  while (
    current &&
    typeof current === "object" &&
    !seen.has(current as object)
  ) {
    seen.add(current as object);
    const shape = current as ErrorShape;
    if (
      typeof shape.message === "string" &&
      shape.message &&
      !messages.includes(shape.message)
    ) {
      messages.push(shape.message);
    }
    current = shape.cause;
  }
  if (messages.length === 0 && typeof error === "string") {
    messages.push(error);
  }
  return messages.join(" <- ");
}

export function isTransientDbError(error: unknown): boolean {
  const { sqlState, status } = extractSqlStateAndStatus(error);

  // A Postgres SQLSTATE outside the transient set (e.g. 42P01 undefined
  // table, 28P01 invalid password) is deterministic — retrying won't help.
  if (sqlState && /^[0-9A-Z]{5}$/.test(sqlState)) {
    return isTransientSqlState(sqlState);
  }
  if (status !== undefined) {
    return [408, 425, 429, 500, 502, 503, 504].includes(status);
  }

  const text = collectErrorInfo(error);
  return TRANSIENT_MESSAGE_PATTERNS.some((pattern) => text.includes(pattern));
}

const DEFAULT_DELAYS_MS = [300, 1000, 2500];

export async function withDbRetry<T>(
  fn: () => PromiseLike<T>,
  delaysMs: readonly number[] = DEFAULT_DELAYS_MS,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
    try {
      // fn must build a fresh query on each call (e.g. () => db.select()…)
      // so a retry re-executes instead of re-awaiting a settled thenable.
      return await fn();
    } catch (error) {
      lastError = error;
      const isLastAttempt = attempt === delaysMs.length;
      if (isLastAttempt || !isTransientDbError(error)) throw error;
      const message =
        error instanceof Error ? error.message : "transient database error";
      const chain = formatErrorChain(error) || message;
      const { sqlState, status } = extractSqlStateAndStatus(error);
      const detail = [
        chain,
        sqlState ? `sqlstate=${sqlState}` : "",
        status !== undefined ? `status=${status}` : "",
      ]
        .filter(Boolean)
        .join(" | ")
        .slice(0, 500);
      console.warn(
        `[db] transient error on attempt ${attempt + 1}, retrying: ${detail}`,
      );
      await new Promise((resolve) => setTimeout(resolve, delaysMs[attempt]));
    }
  }
  throw lastError;
}
