import { it, expect, beforeEach } from "vitest";
import { createSeed } from "@/services/mocks/seed";
import { executeCommand } from "@/services/mocks/engine";
import type { Command } from "@/services/contracts/commands";
import type { Role } from "@/domain/types";
import {
  buyerJourney,
  buyerDues,
  stages,
  fundTotals,
} from "@/domain/operations";
import { currentActor } from "@/services/mocks/engine";
import { deadline } from "@/domain/support";
import { canModule, canWrite } from "@/domain/permissions";
const now = Date.parse("2026-12-21T10:00:00+07:00");
let state = createSeed(now);
beforeEach(() => {
  state = createSeed(now);
});
function run(
  c: Command,
  role: Role = "buyer",
  id = role === "buyer" ? "buyer-demo" : "staff-" + role,
  at = now,
) {
  const result = executeCommand(state, c, { role, id }, at);
  state = result.state;
  return result.result.id;
}
const price = () => state.properties.find((p) => p.id === "A0302")!.price;
const hold = () =>
  run({
    type: "hold",
    propertyId: "A0302",
    buyerId: "buyer-demo",
    price: price(),
    key: "hold1",
    scenario: "normal",
    accepted: true,
  });
const pay = (id: string) =>
  run({
    type: "pay",
    id,
    key: "payment1",
    result: "success",
    accepted: true,
    method: "Thẻ mô phỏng",
  });

function live() {
  run({ type: "reset", sample: "live-ops", confirmed: true }, "admin");
}
it("01, 21, 43, 45 · customer, journey, dues and property stay together", () => {
  expect(buyerJourney(state, "buyer-demo", "").progress).toBe(0);
  live();
  for (const o of state.opportunities) {
    expect(stages).toContain(o.stage);
    expect(o.name).toContain(
      state.customers.find((c) => c.id === o.customerId)!.name,
    );
  }
  expect(buyerDues(state, "customer-2")).toHaveLength(0);
  expect(buyerDues(state, "buyer-demo").map((d) => d.propertyId)).toEqual(
    Array(4).fill("A0204"),
  );
  const draft = state.reservations.find((r) => r.propertyId === "B0401")!;
  expect(buyerJourney(state, draft.buyerId, draft.id).done).toEqual([
    true,
    false,
    false,
    true,
    true,
    false,
    false,
  ]);
  draft.status = "HOLD_CANCELLED";
  expect(buyerJourney(state, draft.buyerId, draft.id).progress).toBe(0);
});
it.each(["rejected", "pending", "failed", "settled"])(
  "02,23 · refund 20m %s",
  (end) => {
    const id = pay(hold());
    const approvalId = run({
      type: "refund",
      id,
      reason: "Hoàn một phần",
      amount: 20000000,
    });
    expect(fundTotals(state)).toMatchObject({
      available: 80000000,
      pending: 20000000,
      settled: 0,
    });
    run(
      {
        type: "approve",
        id: approvalId,
        approve: end !== "rejected",
        reason: "Đối chiếu",
      },
      "finance",
    );
    if (end === "settled" || end === "failed")
      run(
        {
          type: "settle",
          id,
          approvalId,
          key: "settlement",
          failure: end === "failed" ? "Sai chứng từ" : undefined,
        },
        "finance",
      );
    const t = fundTotals(state);
    expect(t.available + t.allocated + t.pending + t.settled).toBe(t.gross);
    expect(t.available).toBe(
      ["rejected", "failed"].includes(end) ? 100000000 : 80000000,
    );
    expect(t.settled).toBe(end === "settled" ? 20000000 : 0);
    expect(t.pending).toBe(end === "pending" ? 20000000 : 0);
  },
);
it("03,04,07,22,24 · A0302 signs once, allocates, reverses and schedules", () => {
  const res = hold();
  const paymentId = pay(res);
  expect(state.opportunities[0].stage).toBe("Đặt cọc");
  const id = run({ type: "contract", action: "draft", id: res }, "legal");
  expect(state.opportunities[0].stage).toBe("Hợp đồng");
  expect(state.commissions ?? []).toHaveLength(0);
  run(
    {
      type: "save",
      entity: "contracts",
      values: { id, version: "1", checklist: "Căn, Hồ sơ" },
    },
    "legal",
  );
  run({ type: "contract", action: "review", version: 2, id }, "legal");
  run(
    {
      type: "approve",
      id: state.approvals[0].id,
      approve: true,
      reason: "Đã kiểm",
    },
    "legal",
    "staff-legal-2",
  );
  const sign = { type: "contract", action: "sign", version: 2, id } as const;
  run(sign, "legal");
  expect(() => run(sign, "legal")).toThrow();
  const dues = buyerDues(state, "buyer-demo");
  expect(dues).toHaveLength(4);
  expect(dues[0]).toMatchObject({
    plannedAmount: 2472000000,
    allocatedAmount: 100000000,
  });
  expect(dues.reduce((s, d) => s + d.plannedAmount, 0)).toBe(8240000000);
  expect(state.opportunities[0].stage).toBe("Thành công");
  expect(state.commissions).toHaveLength(1);
  const entry = state.ledger!.find((e) => e.kind === "ALLOCATION")!;
  run(
    {
      type: "reverse-ledger",
      entryId: entry.id,
      reason: "Đối chiếu",
      key: "rev",
    },
    "finance",
  );
  expect(state.ledger!.find((e) => e.id === entry.id)).toEqual(entry);
  const alloc = {
    type: "allocate",
    paymentId,
    installmentId: dues[0].id,
    amount: 100000000,
    key: "alloc",
    reason: "Đã kiểm",
  } as const;
  run(alloc, "finance");
  run(alloc, "finance");
  expect(fundTotals(state).allocated).toBe(100000000);
  run(
    {
      type: "handover",
      action: "schedule",
      contractId: id,
      date: "2027-01-30",
    },
    "support",
  );
  expect(state.handovers![0].propertyId).toBe("A0302");
});
it("05,17,27 · HR transfers responsibilities and revokes previous session", () => {
  expect(canModule("hr", "management", "teams")).toBe(true);
  expect(canModule("hr", "crm", "customers")).toBe(false);
  for (const key of ["settings", "cms", "security"])
    expect(canModule("manager", "management", key)).toBe(false);
  expect(canWrite("manager", "employees")).toBe(false);
  const from = "staff-sales";
  const change = {
    type: "save",
    entity: "employees",
    values: {
      id: from,
      name: "Linh",
      role: "sales",
      team: "Kinh doanh",
      active: "true",
      branch: "Huế",
    },
  } as const;
  expect(() => run(change, "hr")).toThrow();
  expect(() =>
    run({ type: "transfer", from, to: "staff-support" }, "hr"),
  ).toThrow();
  run({ type: "transfer", from, to: "staff-leader" }, "hr");
  run(change, "hr");
  expect(currentActor(state, { role: "sales", id: from })).toBe(false);
  expect(state.employees.find((e) => e.id === from)?.moves?.[0].to).toBe("Huế");
});
it("08,09 · DSR rejects a stale second decision", () => {
  const id = run({
    type: "privacy-request",
    action: "submit",
    reason: "Xem",
    kind: "ACCESS",
  });
  const decision = {
    type: "privacy-request",
    action: "resolve",
    status: "FULFILLED",
    resolutionNote: "Đã gửi",
    id,
  } as const;
  run(decision, "legal");
  expect(() => run(decision, "admin")).toThrow(/409/);
});
it("20 · timestamp distinguishes a late resolution", () => {
  const t = state.tickets[0];
  const at = deadline(t) + 1;
  run(
    {
      type: "save",
      entity: "tickets",
      values: {
        title: t.title,
        id: t.id,
        revision: t.revision ?? "1",
        status: "Đã giải quyết",
      },
    },
    "support",
    undefined,
    at,
  );
  expect(state.tickets[0].resolvedAt).toBe(at);
  expect(state.tickets[0].resolvedAt!).toBeGreaterThan(
    deadline(state.tickets[0]),
  );
});
it("N10 · postSignature ignores lost opportunities when attributing commission", () => {
  state.employees.push({
    id: "staff-sales-2",
    name: "Trần Hải Nam",
    role: "sales",
    team: "Kinh doanh",
    branch: "Trụ sở",
    active: true,
  });
  state.opportunities.unshift({
    id: "opp-lost-old",
    name: "Minh Anh · A0302 (cũ)",
    customerId: "buyer-demo",
    propertyId: "A0302",
    stage: "Không thành công",
    amount: price(),
    expectedDate: "2026-12-01",
    nextAction: "Đóng hồ sơ cũ",
    lostReason: "Đổi nhu cầu",
    assignee: "staff-sales-2",
  });
  const res = hold();
  pay(res);
  const id = run({ type: "contract", action: "draft", id: res }, "legal");
  run(
    {
      type: "save",
      entity: "contracts",
      values: { id, version: "1", checklist: "Căn, Hồ sơ" },
    },
    "legal",
  );
  run({ type: "contract", action: "review", version: 2, id }, "legal");
  run(
    {
      type: "approve",
      id: state.approvals[0].id,
      approve: true,
      reason: "Hợp lệ",
    },
    "legal",
    "staff-legal-2",
  );
  run({ type: "contract", action: "sign", version: 2, id }, "legal");
  const comm = state.commissions!.find((c) => c.reservationId === res)!;
  expect(comm.splits.find((s) => s.sharePercent === 60)?.employeeId).toBe(
    "staff-sales",
  );
});
