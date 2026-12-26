import { it, expect } from "vitest";
import { createSeed } from "@/services/mocks/seed";
import { executeCommand } from "@/services/mocks/engine";
import { activeStaff } from "@/domain/staff";
import {
  calculateCommission,
  commissionPartiesValid,
} from "@/domain/commission";

it("selects only staff currently active in the requested role", () => {
  const d = createSeed();
  expect(activeStaff(d.employees, "sales").map((e) => e.id)).toEqual([
    "staff-sales",
    "staff-sales-2",
  ]);
  d.employees.find((e) => e.id === "staff-sales")!.role = "leader";
  expect(activeStaff(d.employees, "sales").map((e) => e.id)).toEqual([
    "staff-sales-2",
  ]);
  d.employees.find((e) => e.id === "staff-sales-2")!.active = false;
  expect(activeStaff(d.employees, "sales")).toHaveLength(0);
});
it("rejects stale, duplicate or changed commission beneficiaries even after approval", () => {
  const admin = { id: "staff-admin", role: "admin" as const };
  let d = executeCommand(
    createSeed(),
    { type: "reset", confirmed: true, sample: "live-ops" },
    admin,
  ).state;
  const finance = { id: "staff-finance", role: "finance" as const };
  const c = d.commissions![0],
    id = c.id;
  expect(() => calculateCommission(c.basePrice, "same", "same")).toThrow();
  expect(commissionPartiesValid(d.employees, c)).toBe(true);
  c.splits[1].employeeId = c.splits[0].employeeId;
  expect(() =>
    executeCommand(d, { type: "commission", id, action: "approve" }, finance),
  ).toThrow(/thụ hưởng/);
  d = executeCommand(
    d,
    {
      type: "commission",
      id,
      action: "assign",
      sellerId: "staff-sales-2",
      leaderId: "staff-leader",
    },
    finance,
  ).state;
  d = executeCommand(
    d,
    { type: "commission", id, action: "approve" },
    finance,
  ).state;
  d.employees.find((e) => e.id === "staff-leader")!.active = false;
  expect(() =>
    executeCommand(
      d,
      { type: "commission", id, action: "pay", payoutRef: "test" },
      { ...finance, id: "staff-finance-2" },
    ),
  ).toThrow(/thụ hưởng/);
});
it("does not allocate the primary and leader shares to a single employee", () => {
  const d = createSeed();
  const shares = calculateCommission(8240000000, "staff-sales", "staff-leader");
  expect(shares.splits.map((s) => s.amount)).toEqual([49440000, 32960000]);
  d.employees.find((e) => e.id === "staff-sales")!.team = "Khác";
  expect(commissionPartiesValid(d.employees, shares)).toBe(false);
  expect(commissionPartiesValid(d.employees, { splits: [] })).toBe(false);
});
