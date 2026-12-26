import { HttpGatewayAdapter } from "./http-adapter";
import { ApiError, type ArvessaGateway, type CommandEnvelope } from "../contracts/gateway";

import type { DemoState } from "@/domain/types";

export function createMockGateway(
  getState: () => DemoState,
  commitState: (state: DemoState, message: string) => void,
): ArvessaGateway {
  return {
    mode: "mock",
    async execute(envelope: CommandEnvelope) {
      try {
        const {executeCommand}=await import("../mocks/engine");
        const { state, result } = executeCommand(getState(), envelope.command, envelope.actor);
        commitState(state, result.message);
        return result;
      } catch (error) {
        const msg = error instanceof Error ? error.message : "Lỗi xử lý mô phỏng.";
        throw ApiError.fromMessage(msg);
      }
    },
    async health(organizationId = "arvessa-premier") {
      return {
        mode: "mock",
        status: "ready",
        organizationId,
        checkedAt: Date.now(),
        latencyMs: 0,
      };
    },
  };
}

export function isHttpApiEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_ARVESSA_API_MODE === "http" &&
    Boolean(process.env.NEXT_PUBLIC_ARVESSA_API_URL)
  );
}

export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_ARVESSA_API_URL || "";
}

export { HttpGatewayAdapter };
