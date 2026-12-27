import { describe, expect, it, vi } from "vitest";
import { createSeed } from "@/services/mocks/seed";
import { executeCommand } from "@/services/mocks/engine";
import { buildInstallmentSchedule, paymentPoolSummary, assertPoolCapacity } from "@/domain/receivables";
import { calculateCommission } from "@/domain/commission";
import { effectiveNow, resolveDemoClock, LAW_2027_CUTOVER_MS } from "@/domain/clock";
import { HttpGatewayAdapter, resolveCommandEndpoint } from "@/services/adapters/http-adapter";
import { ApiError } from "@/services/contracts/gateway";

const admin = { role: "admin" as const, id: "staff-admin" };
const buyer = { role: "buyer" as const, id: "buyer-demo" };
const finance1 = { role: "finance" as const, id: "staff-finance" };
const finance2 = { role: "finance" as const, id: "staff-finance-2" };
const legal = { role: "legal" as const, id: "staff-legal" };
const support = { role: "support" as const, id: "staff-support" };

describe("ARVESSA Enterprise Business Rules", () => {
  it("builds exact 4-installment schedule summing to unit price with one-time deposit offset", () => {
    const price = 8_060_000_003; // deliberately triggers rounding remainder
    const deposit = 100_000_000;
    const schedule = buildInstallmentSchedule("res-1", price, deposit, Date.parse("2026-12-25T00:00:00+07:00"));
    expect(schedule).toHaveLength(4);
    const total = schedule.reduce((sum, s) => sum + s.plannedAmount, 0);
    expect(total).toBe(price);
    expect(schedule[0].allocatedAmount).toBe(deposit);
    expect(schedule[0].status).toBe("PARTIAL");
    expect(schedule[1].allocatedAmount).toBe(0);
    expect(schedule.reduce((s, x) => s + x.plannedAmount - x.allocatedAmount, 0)).toBe(price - deposit);
  });

  it("enforces Q-04 shared payment balance pool across allocations and refunds", () => {
    const now = Date.parse("2026-12-25T08:00:00+07:00");
    let state = executeCommand(createSeed(now), { type: "reset", confirmed: true, sample: "live-ops" }, admin, now).state;
    const payment = state.payments.find((p) => p.status === "CONFIRMED" && (state.ledger ?? []).some((e) => e.paymentId === p.id && e.kind === "ALLOCATION"))!;
    expect(payment).toBeDefined();

    // All 100M is already allocated to Milestone 1 -> remaining pool is 0
    const pool = paymentPoolSummary(payment, state.ledger ?? []);
    expect(pool.availablePool).toBe(0);
    expect(() => assertPoolCapacity(payment, state.ledger ?? [], 1, "refund")).toThrow(/422/);

    // Attempting to refund 1 VND while pool is fully allocated must fail
    expect(() =>
      executeCommand(state, { type: "refund", id: payment.id, amount: 1, reason: "Test vượt hạn mức chung" }, buyer, now),
    ).toThrow(/422/);

    // Maker cannot self-reverse own allocation ledger entry
    const allocEntry = state.ledger!.find((e) => e.paymentId === payment.id && e.kind === "ALLOCATION")!;
    expect(() =>
      executeCommand(state, { type: "reverse-ledger", entryId: allocEntry.id, reason: "Tự đảo", key: "rev-self" }, finance1, now),
    ).toThrow(/403/);

    // Independent finance actor CAN reverse -> appends immutable reversal entry and frees pool
    state = executeCommand(
      state,
      { type: "reverse-ledger", entryId: allocEntry.id, reason: "Điều chỉnh đối chiếu độc lập", key: "rev-ok" },
      finance2,
      now,
    ).state;
    const updatedPayment = state.payments.find((p) => p.id === payment.id)!;
    const freedPool = paymentPoolSummary(updatedPayment, state.ledger ?? []);
    expect(freedPool.availablePool).toBe(100_000_000);
    expect(state.ledger!.some((e) => e.kind === "REVERSAL" && e.referenceId === allocEntry.id)).toBe(true);
  });

  it("calculates exact 60/40 commission split and enforces maker-checker payout approval", () => {
    const calc = calculateCommission(8_060_000_005, "staff-sales", "staff-leader", 100);
    expect(calc.splits[0].amount + calc.splits[1].amount).toBe(calc.totalPool);
    expect(calc.splits[0].sharePercent).toBe(60);
    expect(calc.splits[1].sharePercent).toBe(40);

    const now = Date.parse("2026-12-25T08:00:00+07:00");
    let state = executeCommand(createSeed(now), { type: "reset", confirmed: true, sample: "live-ops" }, admin, now).state;
    const comm = state.commissions![0];
    expect(comm.status).toBe("ACCRUED");

    state = executeCommand(state, { type: "commission", id: comm.id, action: "approve" }, finance1, now).state;
    expect(state.commissions![0].status).toBe("APPROVED");

    // Same finance approver cannot confirm disbursement
    expect(() =>
      executeCommand(state, { type: "commission", id: comm.id, action: "pay", payoutRef: "UNC-001" }, finance1, now),
    ).toThrow(/403/);

    state = executeCommand(state, { type: "commission", id: comm.id, action: "pay", payoutRef: "UNC-001" }, finance2, now).state;
    expect(state.commissions![0].status).toBe("PAID");
    expect(state.commissions![0].payoutRef).toBe("UNC-001");
  });

  it("supports handover snag resolution and activates 24-month warranty on delivery", () => {
    const now = Date.parse("2026-12-25T08:00:00+07:00");
    let state = executeCommand(createSeed(now), { type: "reset", confirmed: true, sample: "live-ops" }, admin, now).state;
    const handover = state.handovers![0];

    // Add a HIGH severity snag -> blocks delivery until resolved
    state = executeCommand(
      state,
      { type: "handover", id: handover.id, action: "add-snag", room: "Phòng khách", note: "Nứt gạch góc cửa", severity: "HIGH" },
      buyer,
      now,
    ).state;
    const highSnag = state.handovers![0].snags[0];
    expect(() =>
      executeCommand(state, { type: "handover", id: handover.id, action: "complete-delivery" }, support, now),
    ).toThrow(/422/);

    // Repair alone does not authorize delivery.
    state = executeCommand(
      state,
      { type: "handover", id: handover.id, action: "resolve-snag", snagId: highSnag.id },
      support,
      now,
    ).state;
    expect(()=>executeCommand(state,{type:"handover",id:handover.id,action:"complete-delivery"},support,now)).toThrow(/422/);
    for (const item of state.handovers![0].snags){
      if(item.status==="OPEN")state=executeCommand(state,{type:"handover",id:handover.id,action:"resolve-snag",snagId:item.id},support,now).state;
      state=executeCommand(state,{type:"handover",id:handover.id,action:"accept-snag",snagId:item.id},buyer,now).state;
    }
    const reopen={type:"handover" as const,id:handover.id,action:"reopen-snag" as const,snagId:highSnag.id,note:"Cửa chưa kín"};
    expect(()=>executeCommand(state,reopen,{...buyer,id:"other"},now)).toThrow(/403/);
    state=executeCommand(state,reopen,buyer,now).state;
    expect(()=>executeCommand(state,{type:"handover",id:handover.id,action:"complete-delivery"},support,now)).toThrow(/422/);
    state=executeCommand(state,{...reopen,action:"resolve-snag"},support,now).state;
    state=executeCommand(state,{...reopen,action:"accept-snag"},buyer,now).state;
    state = executeCommand(state, { type: "handover", id: handover.id, action: "complete-delivery" }, support, now).state;
    expect(state.handovers![0].status).toBe("DELIVERED");
    expect(state.handovers![0].warrantyUntil).toBeGreaterThan(now + 700 * 86_400_000);
  });

  it("enforces PDPL 91/2025 DSR statutory retention when buyer has active contracts", () => {
    const now = Date.parse("2026-12-25T08:00:00+07:00");
    let state = executeCommand(createSeed(now), { type: "reset", confirmed: true, sample: "live-ops" }, admin, now).state;
    state = executeCommand(
      state,
      { type: "privacy-request", action: "submit", kind: "ERASURE", reason: "Đề nghị xóa toàn bộ hồ sơ cá nhân" },
      buyer,
      now,
    ).state;
    const dsr = state.privacyRequests![0];

    expect(() =>
      executeCommand(
        state,
        { type: "privacy-request", id: dsr.id, action: "resolve", status: "FULFILLED", resolutionNote: "Xóa ngay" },
        legal,
        now,
      ),
    ).toThrow(/422/);

    state = executeCommand(
      state,
      {
        type: "privacy-request",
        id: dsr.id,
        action: "resolve",
        status: "RETAINED_BY_LAW",
        resolutionNote: "Lưu trữ bắt buộc theo quy định kế toán và hợp đồng.",
      },
      legal,
      now,
    ).state;
    expect(state.privacyRequests![0].status).toBe("RETAINED_BY_LAW");
  });

  it("applies controlled demo clock presets including Law 48/2026 cutover", () => {
    const base = Date.parse("2026-12-25T08:00:00+07:00");
    const c1 = resolveDemoClock("hold-expired");
    expect(effectiveNow(c1, base)).toBe(base + 16 * 60 * 1000);
    const c2 = resolveDemoClock("law-2027");
    expect(effectiveNow(c2, base)).toBe(LAW_2027_CUTOVER_MS);

    let state = createSeed(base);
    state = executeCommand(state, { type: "clock", preset: "law-2027" }, admin, base).state;
    const held = executeCommand(
      state,
      { type: "hold", propertyId: "A0302", buyerId: buyer.id, price: state.properties.find((p) => p.id === "A0302")!.price, accepted: true, key: "hold-2027", scenario: "normal" },
      buyer,
      LAW_2027_CUTOVER_MS,
    );
    expect(() =>
      executeCommand(
        held.state,
        { type: "pay", id: held.result.id, method: "Chuyển khoản mô phỏng", accepted: true, key: "pay-2027", result: "success" },
        buyer,
        LAW_2027_CUTOVER_MS,
      ),
    ).toThrow(/422/);
  });

  it("leaves flagship A0302 AVAILABLE in live-ops preset for 3D walkthrough", () => {
    const state = executeCommand(createSeed(), { type: "reset", confirmed: true, sample: "live-ops" }, admin).state;
    expect(state.properties.find((p) => p.id === "A0302")?.availability).toBe("AVAILABLE");
    expect(state.reservations.length).toBeGreaterThanOrEqual(4);
    expect(state.contracts.length).toBeGreaterThanOrEqual(2);
    expect(state.receivables?.length).toBe(4);
    expect(state.commissions?.length).toBe(1);
    expect(state.handovers?.length).toBe(1);
    expect(state.privacyRequests?.length).toBe(1);
  });

  it("maps commands to REST OpenAPI endpoints and surfaces typed ApiError in HttpGatewayAdapter", async () => {
    expect(resolveCommandEndpoint({ type: "hold", propertyId: "A0302", buyerId: "b", price: 1, accepted: true, key: "k", scenario: "normal" })).toEqual({
      method: "POST",
      path: "/v1/reservations",
    });
    expect(resolveCommandEndpoint({ type: "reconcile", id: "p-1", confirmed: true })).toEqual({
      method: "POST",
      path: "/v1/payments/p-1/reconcile",
    });

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "409 · Xung đột phiên bản." }), {
        status: 409,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const adapter = new HttpGatewayAdapter("https://api.arvessa.example", mockFetch as unknown as typeof fetch);
    await expect(
      adapter.execute({
        organizationId: "arvessa-premier",
        correlationId: "corr-1",
        idempotencyKey: "idem-1",
        expectedVersion: 1,
        actor: buyer,
        command: { type: "hold", propertyId: "A0302", buyerId: buyer.id, price: 8_240_000_000, accepted: true, key: "idem-1", scenario: "normal" },
      }),
    ).rejects.toMatchObject({ name: "ApiError", code: "CONFLICT", status: 409 });
    expect(mockFetch).toHaveBeenCalledWith(
      "https://api.arvessa.example/v1/reservations",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "X-Organization-Id": "arvessa-premier",
          "X-Correlation-Id": "corr-1",
          "Idempotency-Key": "idem-1",
          "If-Match": "1",
        }),
      }),
    );
    expect(ApiError.fromMessage("403 · Cấm truy cập").status).toBe(403);
  });
});
