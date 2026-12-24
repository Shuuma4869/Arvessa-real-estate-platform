import type { Command } from "../contracts/commands";
import {
  ApiError,
  type ApiErrorCode,
  type ArvessaGateway,
  type CommandEnvelope,
  type GatewayHealth,
} from "../contracts/gateway";

interface RouteDescriptor {
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
}

/**
 * Maps every ARVESSA domain command to its canonical REST endpoint matching
 * ARVESSA Enterprise OpenAPI 3.1 (06_System_Design/openapi.json).
 */
export function resolveCommandEndpoint(command: Command): RouteDescriptor {
  switch (command.type) {
    case "hold":
      return { method: "POST", path: "/v1/reservations" };
    case "reservation":
      return { method: "POST", path: `/v1/reservations/${encodeURIComponent(command.id)}/${command.action}` };
    case "pay":
      return { method: "POST", path: "/v1/deposits" };
    case "reconcile":
      return { method: "POST", path: `/v1/payments/${encodeURIComponent(command.id)}/reconcile` };
    case "refund":
      return { method: "POST", path: "/v1/refunds" };
    case "settle":
      return { method: "POST", path: `/v1/refunds/${encodeURIComponent(command.id)}/settle` };
    case "adjustment":
      return { method: "POST", path: `/v1/payments/${encodeURIComponent(command.id)}/adjustments` };
    case "allocate":
      return { method: "POST", path: `/v1/payments/${encodeURIComponent(command.paymentId)}/allocations` };
    case "reverse-ledger":
      return { method: "POST", path: `/v1/ledger/${encodeURIComponent(command.entryId)}/reverse` };
    case "commission":
      return { method: "POST", path: `/v1/commissions/${encodeURIComponent(command.id)}/${command.action}` };
    case "handover":
      return { method: "POST", path: `/v1/handovers/${encodeURIComponent(command.id ?? "new")}/${command.action}` };
    case "privacy-request":
      return { method: "POST", path: `/v1/privacy/requests/${encodeURIComponent(command.id ?? "new")}/${command.action}` };
    case "approve":
      return { method: "POST", path: `/v1/approvals/${encodeURIComponent(command.id)}/decisions` };
    case "request":
      return { method: "POST", path: "/v1/approvals" };
    case "contract":
      return { method: "POST", path: `/v1/contracts/${encodeURIComponent(command.id)}/${command.action}` };
    case "save":
      return { method: "POST", path: `/v1/${encodeURIComponent(command.entity)}` };
    case "delete":
      return { method: "DELETE", path: `/v1/${encodeURIComponent(command.entity)}/${encodeURIComponent(command.id)}` };
    case "merge":
      return { method: "POST", path: `/v1/leads/${encodeURIComponent(command.targetId)}/merge` };
    case "convert":
      return { method: "POST", path: `/v1/leads/${encodeURIComponent(command.id)}/convert` };
    case "stage":
      return { method: "PATCH", path: `/v1/opportunities/${encodeURIComponent(command.id)}/stage` };
    case "quote":
      return { method: "POST", path: "/v1/quotes" };
    case "answer":
      return { method: "POST", path: `/v1/quotes/${encodeURIComponent(command.id)}/decision` };
    case "triage":
      return { method: "POST", path: `/v1/tickets/${encodeURIComponent(command.id)}/${command.action}` };
    case "ticket-message":
      return { method: "POST", path: `/v1/tickets/${encodeURIComponent(command.id)}/messages` };
    case "file":
      return { method: "PUT", path: `/v1/projects/${encodeURIComponent(command.project)}/compliance-file` };
    case "project":
      return { method: "PATCH", path: `/v1/projects/${encodeURIComponent(command.id)}` };
    case "cms":
      return { method: "PUT", path: "/v1/cms" };
    case "cms-restore":
      return { method: "POST", path: `/v1/cms/versions/${command.version}/restore` };
    case "transfer":
      return { method: "POST", path: "/v1/teams/transfer" };
    case "support-access":
      return { method: "POST", path: "/v1/platform/support-access" };
    case "lab-service":
      return { method: "PATCH", path: `/v1/platform/workspaces/${encodeURIComponent(command.workspace)}` };
    case "choice":
      return { method: "POST", path: "/v1/privacy/consents" };
    case "inquiry":
      return { method: "POST", path: "/v1/inquiries" };
    case "waitlist":
      return { method: "POST", path: "/v1/waitlist" };
    default:
      return { method: "POST", path: `/v1/commands/${encodeURIComponent(command.type)}` };
  }
}

function statusToCode(status: number): ApiErrorCode {
  if (status === 403 || status === 401) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 422 || status === 400) return "UNPROCESSABLE";
  return "UNAVAILABLE";
}

export class HttpGatewayAdapter implements ArvessaGateway {
  readonly mode = "http" as const;
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;

  constructor(baseUrl: string, fetcher: typeof fetch = fetch) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.fetcher = fetcher;
  }

  async execute(envelope: CommandEnvelope) {
    const { method, path } = resolveCommandEndpoint(envelope.command);
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Organization-Id": envelope.organizationId,
      "X-Correlation-Id": envelope.correlationId,
      "Idempotency-Key": envelope.idempotencyKey,
    };
    if (envelope.expectedVersion !== undefined) {
      headers["If-Match"] = String(envelope.expectedVersion);
    }

    let response: Response;
    try {
      response = await this.fetcher(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: method === "DELETE" ? undefined : JSON.stringify(envelope.command),
        credentials: "include",
      });
    } catch {
      throw new ApiError("UNAVAILABLE", "503 · Không kết nối được máy chủ API. Có thể thử lại với cùng Idempotency-Key.", {
        retryable: true,
      });
    }

    const body = await response.json().catch(() => ({})) as {
      id?: string;
      message?: string;
      fieldErrors?: Record<string, string>;
    };

    if (!response.ok) {
      throw new ApiError(
        statusToCode(response.status),
        body.message || `${response.status} · Yêu cầu API thất bại.`,
        { fieldErrors: body.fieldErrors },
      );
    }

    return {
      id: body.id ?? envelope.idempotencyKey,
      message: body.message ?? "Đã xử lý qua API máy chủ.",
    };
  }

  async health(organizationId = "arvessa-premier"): Promise<GatewayHealth> {
    const started = Date.now();
    try {
      const response = await this.fetcher(`${this.baseUrl}/v1/health`, {
        headers: { "X-Organization-Id": organizationId },
      });
      return {
        mode: "http",
        status: response.ok ? "ready" : "degraded",
        organizationId,
        checkedAt: Date.now(),
        latencyMs: Date.now() - started,
      };
    } catch {
      return {
        mode: "http",
        status: "offline",
        organizationId,
        checkedAt: Date.now(),
      };
    }
  }
}
