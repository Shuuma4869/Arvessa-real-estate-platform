import type {Payment} from "./types";

export function discrepancy(p: Payment) {
  if (p.reportedAmount === undefined) return "Chưa báo";
  if (p.reportedAmount < p.amount) return "Thiếu";
  return p.reportedAmount > p.amount ? "Thừa" : "Khớp";
}

export function repeated(p: Payment, all: Payment[]) {
  return !!p.incomingRef && all.some(other =>
    other.id !== p.id && other.incomingRef === p.incomingRef && other.status !== "FAILED");
}
