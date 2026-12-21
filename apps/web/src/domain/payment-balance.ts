import type { Payment } from "./types";

export function refunded(payment: Payment) {
  if (!payment.refundLedger && payment.status === "REFUNDED") return payment.amount;
  return (payment.refundLedger ?? []).reduce((sum, entry) =>
    entry.failure ? sum : sum + entry.amount, 0);
}

export function balance(payment: Payment) {
  return payment.amount - refunded(payment);
}

export function confirmed(payment: Payment) {
  return ["CONFIRMED", "REFUND_REQUESTED", "REFUND_APPROVED"].includes(payment.status);
}
