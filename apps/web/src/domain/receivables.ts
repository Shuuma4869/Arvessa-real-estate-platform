import { checkedVnd } from "./inventory";
import type { Payment } from "./types";

export type InstallmentStatus = "PLANNED" | "OPEN" | "PARTIAL" | "SETTLED" | "OVERDUE";

export interface ReceivableInstallment {
  id: string;
  reservationId: string;
  contractId?: string;
  sequence: 1 | 2 | 3 | 4;
  label: string;
  percent: number;
  dueDate: string;
  plannedAmount: number;
  allocatedAmount: number;
  status: InstallmentStatus;
}

export type LedgerEntryKind = "CREDIT" | "ALLOCATION" | "REFUND" | "REVERSAL";

export interface LedgerEntry {
  id: string;
  paymentId: string;
  installmentId?: string;
  kind: LedgerEntryKind;
  amount: number;
  referenceId?: string;
  reason: string;
  actorId: string;
  approvedById?: string;
  at: number;
  reversed?: boolean;
}

const MILESTONES: ReadonlyArray<{ sequence: 1 | 2 | 3 | 4; label: string; percent: number; offsetDays: number }> = [
  { sequence: 1, label: "Đợt 1 · Ký HĐMB (đã cấn trừ cọc)", percent: 30, offsetDays: 15 },
  { sequence: 2, label: "Đợt 2 · Tiến độ phần thân", percent: 40, offsetDays: 120 },
  { sequence: 3, label: "Đợt 3 · Thông báo bàn giao", percent: 25, offsetDays: 270 },
  { sequence: 4, label: "Đợt 4 · Cấp giấy chứng nhận", percent: 5, offsetDays: 365 },
];

export function buildInstallmentSchedule(
  reservationId: string,
  unitPrice: number,
  depositAmount = 0,
  baseDateMs = Date.now(),
  contractId?: string,
): ReceivableInstallment[] {
  checkedVnd(unitPrice, 1);
  checkedVnd(depositAmount, 0);
  if (depositAmount > unitPrice) {
    throw new Error("422 · Số tiền cọc không được vượt quá giá trị căn hộ.");
  }

  let running = 0;
  return MILESTONES.map((m, index) => {
    const isLast = index === MILESTONES.length - 1;
    const plannedAmount = isLast
      ? unitPrice - running
      : Math.floor((unitPrice * m.percent + 50) / 100);
    running += plannedAmount;

    const allocatedAmount = m.sequence === 1 ? Math.min(plannedAmount, depositAmount) : 0;
    const due = new Date(baseDateMs + m.offsetDays * 86_400_000).toISOString().slice(0, 10);
    const status: InstallmentStatus =
      allocatedAmount >= plannedAmount
        ? "SETTLED"
        : allocatedAmount > 0
          ? "PARTIAL"
          : m.sequence === 1
            ? "OPEN"
            : "PLANNED";

    return {
      id: `${reservationId}-due-${m.sequence}`,
      reservationId,
      contractId,
      sequence: m.sequence,
      label: m.label,
      percent: m.percent,
      dueDate: due,
      plannedAmount,
      allocatedAmount,
      status,
    };
  });
}

export function refreshInstallmentStatus(
  item: ReceivableInstallment,
  nowMs = Date.now(),
): InstallmentStatus {
  if (item.allocatedAmount >= item.plannedAmount) return "SETTLED";
  const dueMs = Date.parse(`${item.dueDate}T23:59:59+07:00`);
  if (Number.isFinite(dueMs) && nowMs > dueMs) return "OVERDUE";
  if (item.allocatedAmount > 0) return "PARTIAL";
  return item.sequence === 1 ? "OPEN" : "PLANNED";
}

/**
 * Computes the shared payment balance pool (QA Q-04 invariant):
 * allocatedTotal + pendingOrSettledRefundTotal <= confirmedAmount.
 */
export function paymentPoolSummary(
  payment: Payment,
  ledger: LedgerEntry[] = [],
): {
  confirmedAmount: number;
  allocatedTotal: number;
  refundCommitted: number;
  availablePool: number;
} {
  const confirmedAmount = payment.amount;
  const reversedIds = new Set(
    ledger
      .filter((e) => e.paymentId === payment.id && e.kind === "REVERSAL" && e.referenceId)
      .map((e) => e.referenceId!),
  );

  const allocatedTotal = ledger
    .filter(
      (e) =>
        e.paymentId === payment.id &&
        e.kind === "ALLOCATION" &&
        !e.reversed &&
        !reversedIds.has(e.id),
    )
    .reduce((sum, e) => sum + e.amount, 0);

  const settledRefunds = (payment.refundLedger ?? []).reduce(
    (sum, r) => (r.failure ? sum : sum + r.amount),
    0,
  );
  const pendingRefund =
    payment.status === "REFUND_REQUESTED" || payment.status === "REFUND_APPROVED"
      ? (payment.refundOrder?.amount ?? 0)
      : 0;
  const legacyFullRefund =
    !payment.refundLedger && payment.status === "REFUNDED" ? payment.amount : 0;

  const refundCommitted = legacyFullRefund || settledRefunds + pendingRefund;
  const availablePool = Math.max(0, confirmedAmount - allocatedTotal - refundCommitted);

  return { confirmedAmount, allocatedTotal, refundCommitted, availablePool };
}

export function assertPoolCapacity(
  payment: Payment,
  ledger: LedgerEntry[],
  requestedAmount: number,
  purpose: "allocation" | "refund",
) {
  checkedVnd(requestedAmount, 1);
  const pool = paymentPoolSummary(payment, ledger);
  if (requestedAmount > pool.availablePool) {
    throw new Error(
      `422 · ${purpose === "allocation" ? "Số tiền phân bổ" : "Số tiền hoàn"} vượt số dư khả dụng chung (${pool.availablePool.toLocaleString("vi-VN")} ₫).`,
    );
  }
  return pool;
}
