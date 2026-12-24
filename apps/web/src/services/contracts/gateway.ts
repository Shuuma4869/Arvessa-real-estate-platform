import type { Actor, Command, CommandResult } from "./commands";

export type ApiErrorCode = "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "UNPROCESSABLE" | "UNAVAILABLE";

export const ERROR_STATUS_MAP: Record<ApiErrorCode, number> = {
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  UNAVAILABLE: 503,
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  readonly fieldErrors?: Record<string, string>;

  constructor(
    code: ApiErrorCode,
    message: string,
    options?: { fieldErrors?: Record<string, string>; retryable?: boolean },
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = ERROR_STATUS_MAP[code];
    this.fieldErrors = options?.fieldErrors;
    this.retryable = options?.retryable ?? code === "UNAVAILABLE";
  }

  static fromMessage(message: string): ApiError {
    if (/^403\b/.test(message)) return new ApiError("FORBIDDEN", message);
    if (/^404\b/.test(message)) return new ApiError("NOT_FOUND", message);
    if (/^409\b/.test(message)) return new ApiError("CONFLICT", message);
    if (/^422\b/.test(message)) return new ApiError("UNPROCESSABLE", message);
    if (/^503\b/.test(message)) return new ApiError("UNAVAILABLE", message, { retryable: true });
    return new ApiError("UNPROCESSABLE", message);
  }
}

export interface CommandEnvelope<T extends Command = Command> {
  organizationId: string;
  correlationId: string;
  idempotencyKey: string;
  expectedVersion?: number | string;
  actor: Actor;
  command: T;
}

export interface GatewayHealth {
  mode: "mock" | "http";
  status: "ready" | "degraded" | "offline";
  organizationId: string;
  checkedAt: number;
  latencyMs?: number;
}

export interface ArvessaGateway {
  readonly mode: "mock" | "http";
  execute(envelope: CommandEnvelope): Promise<CommandResult>;
  health(organizationId?: string): Promise<GatewayHealth>;
}

export function createCorrelationId(prefix = "arv"): string {
  const rand = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}
