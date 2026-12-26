import type { Employee } from "./types";
import { checkedVnd } from "./inventory";

export type CommissionStatus =
  "UNASSIGNED" | "ELIGIBLE" | "ACCRUED" | "APPROVED" | "PAID" | "CLAWBACK";

export interface CommissionSplit {
  employeeId: string;
  roleLabel: string;
  sharePercent: number;
  amount: number;
}

export interface CommissionRecord {
  id: string;
  reservationId: string;
  contractId: string;
  propertyId: string;
  basePrice: number;
  rateBps: number;
  totalPool: number;
  splits: CommissionSplit[];
  status: CommissionStatus;
  approvedById?: string;
  payoutRef?: string;
  clawbackReason?: string;
  at: number;
}

/**
 * Calculates integer VND commission pool from basis points (default 100 bps = 1%)
 * and splits 60/40 between primary sales consultant and team leader.
 * Remainder đồng goes to primary consultant so sum(splits) === totalPool.
 */
export function calculateCommission(
  basePrice: number,
  primarySalesId: string,
  leaderId: string,
  rateBps = 100,
): { totalPool: number; splits: CommissionSplit[] } {
  if (!primarySalesId || !leaderId || primarySalesId === leaderId)
    throw Error("422 · Cần hai người thụ hưởng khác nhau.");
  const totalPool = commissionPool(basePrice, rateBps);
  const leaderShare = Math.floor((totalPool * 40 + 50) / 100);
  const primaryShare = totalPool - leaderShare;

  return {
    totalPool,
    splits: [
      {
        employeeId: primarySalesId,
        roleLabel: "Tư vấn viên phụ trách",
        sharePercent: 60,
        amount: primaryShare,
      },
      {
        employeeId: leaderId,
        roleLabel: "Trưởng nhóm kinh doanh",
        sharePercent: 40,
        amount: leaderShare,
      },
    ],
  };
}

export function commissionPool(basePrice: number, rateBps = 100) {
  checkedVnd(basePrice, 1);
  if (!Number.isInteger(rateBps) || rateBps < 1 || rateBps > 1500)
    throw Error("422 · Tỷ lệ hoa hồng không hợp lệ.");
  return Math.floor((basePrice * rateBps + 5000) / 10000);
}

export function commissionPartiesValid(
  employees: Employee[],
  record: Pick<CommissionRecord, "splits">,
) {
  const [seller, leader] = record.splits;
  if (record.splits.length !== 2 || seller.employeeId === leader.employeeId)
    return false;
  const sales = employees.find(
    (e) => e.id === seller.employeeId && e.active && e.role === "sales",
  );
  return (
    !!sales?.team &&
    employees.some(
      (e) =>
        e.id === leader.employeeId &&
        e.active &&
        e.role === "leader" &&
        e.team === sales.team,
    )
  );
}
