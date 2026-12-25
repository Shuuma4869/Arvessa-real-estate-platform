import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeCommand } from "@/services/mocks/engine";
import { createSeed } from "@/services/mocks/seed";
import type { Command } from "@/services/contracts/commands";
import { roles } from "@/domain/types";

export const dynamic = "force-dynamic";

const envelopeSchema = z.object({
  organizationId: z.string().min(1),
  correlationId: z.string().min(1),
  idempotencyKey: z.string().min(1),
  actor: z.object({
    role: z.enum(roles),
    id: z.string().min(1),
  }),
  command: z.record(z.string(), z.unknown()),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = envelopeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid command envelope", issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const { organizationId, correlationId, idempotencyKey, actor, command } = parsed.data;
    const state = createSeed(1794700800000);
    state.organizationId = organizationId;

    const { result } = executeCommand(state, command as unknown as Command, actor);
    return NextResponse.json(
      {
        accepted: true,
        organizationId,
        correlationId,
        idempotencyKey,
        result,
        note: "Stateless preview execution — attach PostgreSQL repository to persist mutations.",
      },
      {
        status: 200,
        headers: {
          "x-correlation-id": correlationId,
          "x-idempotency-key": idempotencyKey,
          "x-arvessa-api-version": "4.0.0",
        },
      },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Command execution failed" },
      { status: 422 },
    );
  }
}
