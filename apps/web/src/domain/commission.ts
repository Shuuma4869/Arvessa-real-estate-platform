import { checkedVnd } from "./inventory";

export type CommissionStatus = "ELIGIBLE" | "ACCRUED" | "APPROVED" | "PAID" | "CLAWBACK";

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
  checkedVnd(basePrice, 1);
  if (!Number.isInteger(rateBps) || rateBps < 1 || rateBps > 1500) {
    throw new Error("422 · Tỷ lệ hoa hồng (bps) không hợp lệ.");
  }
  const totalPool = Math.floor((basePrice * rateBps + 5000) / 10000);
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
