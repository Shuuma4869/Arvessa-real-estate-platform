import type { DemoState, Reservation, Payment } from "@/domain/types";
import {
  paymentPoolSummary,
  buildInstallmentSchedule,
} from "@/domain/receivables";
import { calculateCommission, commissionPool } from "@/domain/commission";
import { updateDeal } from "@/domain/operations";

export function credit(
  state: DemoState,
  r: Reservation,
  p: Payment,
  at: number,
  actorId: string,
) {
  const ledger = (state.ledger ??= []);
  if (ledger.some((e) => e.paymentId === p.id && e.kind === "CREDIT")) return;
  ledger.unshift({
    id: "credit-" + p.id,
    paymentId: p.id,
    kind: "CREDIT",
    amount: p.amount,
    actorId,
    at,
    reason: "Xác nhận cọc " + r.propertyId,
  });
  updateDeal(state, r, "Đặt cọc");
}
export function postSignature(
  state: DemoState,
  r: Reservation,
  contractId: string,
  at: number,
  actorId: string,
) {
  const dues = (state.receivables ??= []);
  const ledger = (state.ledger ??= []);
  const commissions = (state.commissions ??= []);
  const payment = state.payments.find(
    (p) => p.reservationId === r.id && p.status === "CONFIRMED",
  );
  if (!payment) throw Error("422 · Cần đối soát cọc trước khi ký.");
  credit(state, r, payment, at, actorId);
  if (!dues.some((d) => d.reservationId === r.id)) {
    const amount = paymentPoolSummary(payment, ledger).availablePool;
    const plan = buildInstallmentSchedule(
      r.id,
      r.price,
      amount,
      at,
      contractId,
    );
    dues.push(...plan);
    if (plan[0].allocatedAmount > 0)
      ledger.unshift({
        id: "alloc-" + payment.id,
        paymentId: payment.id,
        installmentId: plan[0].id,
        kind: "ALLOCATION",
        amount: plan[0].allocatedAmount,
        actorId,
        at,
        reason: "Cấn trừ cọc kỳ đầu · " + r.propertyId,
      });
  }
  if (!commissions.some((c) => c.reservationId === r.id)) {
    const owner =
      state.opportunities.find(
        (o) =>
          o.customerId === r.buyerId &&
          o.propertyId === r.propertyId &&
          o.stage !== "Không thành công",
      )?.assignee ?? state.customers.find((c) => c.id === r.buyerId)?.assignee;
    const seller = state.employees.find(
      (e) => e.id === owner && e.active && e.role === "sales",
    );
    const leads = state.employees.filter(
      (e) =>
        seller?.team &&
        e.active &&
        e.role === "leader" &&
        e.team === seller.team,
    );
    const assigned =
      seller && leads.length === 1
        ? calculateCommission(r.price, seller.id, leads[0].id)
        : { totalPool: commissionPool(r.price), splits: [] };
    commissions.unshift({
      id: "comm-" + r.id,
      reservationId: r.id,
      contractId,
      propertyId: r.propertyId,
      basePrice: r.price,
      rateBps: 100,
      ...assigned,
      status: assigned.splits.length ? "ACCRUED" : "UNASSIGNED",
      at,
    });
  }
  updateDeal(state, r, "Thành công");
}
