import { checkDeposit } from "./council";
import type { DemoState, Employee, Opportunity, Reservation } from "./types";
import { canModule } from "./permissions";
import { paymentPoolSummary } from "./receivables";
import { confirmed, refunded } from "./payment-balance";

export const funnel = [
  "Mới",
  "Tư vấn",
  "Tham quan",
  "Đàm phán",
  "Đặt cọc",
  "Hợp đồng",
  "Thành công",
];
export const stages = [...funnel, "Không thành công"];
export const openOpportunity = (o: Opportunity) =>
  !["Thành công", "Không thành công", "Thất bại"].includes(o.stage);

export function updateDeal(state: DemoState, res: Reservation, stage: string) {
  const deals = state.opportunities.filter(
    (o) =>
      o.customerId === res.buyerId &&
      o.propertyId === res.propertyId &&
      o.stage !== "Không thành công",
  );
  for (const deal of deals) {
    deal.stage = stage;
    deal.amount = res.price;
    deal.nextAction =
      stage === "Hợp đồng"
        ? "Hoàn thiện hồ sơ ký"
        : stage === "Thành công"
          ? "Hẹn bàn giao"
          : stage === "Đặt cọc"
            ? "Kiểm tra cọc và lập hợp đồng"
            : "Liên hệ lại khách";
  }
}
export function fundTotals(state: DemoState) {
  const totals = {
    gross: 0,
    allocated: 0,
    pending: 0,
    settled: 0,
    available: 0,
  };
  for (const payment of state.payments) {
    if (!confirmed(payment) && payment.status !== "REFUNDED") continue;
    const pool = paymentPoolSummary(payment, state.ledger);
    const paid = refunded(payment);
    totals.gross += pool.confirmedAmount;
    totals.allocated += pool.allocatedTotal;
    totals.settled += paid;
    totals.pending += pool.refundCommitted - paid;
    totals.available += pool.availablePool;
  }
  return totals;
}
export function canReceive(
  from: Employee | undefined,
  to: Employee | undefined,
  state?: DemoState,
) {
  if (!from || !to?.active || from.id === to.id) return false;
  if (state) {
    const allowed = (name: string) => canModule(to.role, "crm", name);
    if (state.leads.some((l) => l.assignee === from.id) && !allowed("leads"))
      return false;
    if (
      state.customers.some((c) => c.assignee === from.id) &&
      !allowed("customers")
    )
      return false;
    if (
      state.opportunities.some((o) => o.assignee === from.id) &&
      !allowed("pipeline")
    )
      return false;
    if (
      state.tasks.some(
        (t) => t.assignee === from.id && t.status !== "Hoàn thành",
      ) &&
      !allowed("tasks")
    )
      return false;
    if (
      state.appointments.some(
        (a) =>
          a.staff === from.id &&
          ["Chờ xác nhận", "Đã xác nhận"].includes(a.status),
      ) &&
      !allowed("appointments")
    )
      return false;
    if (
      (state.handovers?.some(
        (h) => h.assignee === from.id && h.status !== "DELIVERED",
      ) ||
        state.tickets.some(
          (t) => t.assignee === from.id && t.status !== "Đã giải quyết",
        )) &&
      !allowed("support")
    )
      return false;
  }
  const sales = ["sales", "leader"];
  return sales.includes(from.role)
    ? sales.includes(to.role) && from.team === to.team
    : from.role === to.role && from.team === to.team;
}
export function buyerDues(state: DemoState, buyer: string) {
  const mine = state.reservations.filter((r) => r.buyerId === buyer);
  return (state.receivables ?? []).flatMap((item) => {
    const r = mine.find((r) => r.id === item.reservationId);
    if (!r) return [];
    return [{ ...item, propertyId: r.propertyId }];
  });
}

export function buyerJourney(data: DemoState, id: string, choice: string) {
  const mine = data.reservations.filter((r) => r.buyerId === id);
  const closed = (r: Reservation) =>
    ["HOLD_CANCELLED", "HOLD_EXPIRED", "HOLD_CONFLICT"].includes(r.status);
  const res =
    mine.find((r) => r.id === choice) ??
    mine.find((r) => !closed(r)) ??
    mine[0];
  const property = res?.propertyId;
  const ended = !!res && closed(res);
  const contract = data.contracts.find(
    (c) => c.customerId === id && c.reservationId === res?.id,
  );
  const signed = contract?.status === "Đã ký demo";
  const delivered =
    signed &&
    data.handovers?.some(
      (h) =>
        h.contractId === contract.id &&
        h.buyerId === id &&
        h.status === "DELIVERED",
    );
  const visit = data.appointments.find(
    (a) =>
      a.id===res?.visitId&&a.customerId === id &&
      a.propertyId === property &&
      a.status === "Đã hoàn thành",
  );
  const quote = data.quotes?.find(
    (q) =>
      q.id===res?.quoteId&&q.unit === property &&
      q.buyer === id &&
      q.visit === res?.visitId &&
      q.decision === "yes",
  );
  const hold = !!res && !ended && res.status !== "HOLD_REQUESTED";
  const deposit =
    hold &&
    ["DEPOSIT_CONFIRMED", "CONTRACT_PENDING", "CONTRACT_COMPLETED"].includes(
      res.status,
    );
  const done = [!!res, !!visit, !!quote, hold, deposit, signed, !!delivered];
  return {
    mine,
    res,
    ended,
    done,
    visit,
    quote,
    progress: ended
      ? 0
      : Math.round(
          [hold, deposit, signed, delivered].filter(Boolean).length * 25,
        ),
  };
}

export function sceneHref(p: { id: string; projectId: string }) {
  return p.projectId === "stillwater"
    ? "/showroom?view=cinema&unit=" + p.id
    : "/explorer?project=" + p.projectId + "&unit=" + p.id;
}
export function mayHold(project: DemoState["projects"][number]) {
  return project.published && project.policy.eligible;
}

export function refundQueues(state: DemoState) {
  const queue = (status:"REFUND_REQUESTED"|"REFUND_APPROVED") => {
    const rows=state.payments.filter(p=>p.status===status);
    const amount=rows.reduce((sum,p)=>sum+paymentPoolSummary(p,state.ledger).refundCommitted-refunded(p),0);
    return {count:rows.length, amount};
  };
  return {requested:queue("REFUND_REQUESTED"),approved:queue("REFUND_APPROVED")};
}

export function depositBlock(project: DemoState["projects"][number],price:number,now:number) {
  if (!mayHold(project)) return "Chưa mở cọc";
  if (!now) return "Đang kiểm tra hồ sơ";
  try {
    checkDeposit(project.file,project.id,price,0,project.policy.amount,now);
    return "";
  } catch(error) {
    return error instanceof Error ? error.message.replace(/^422 · /,"") : "Cần rà soát hồ sơ.";
  }
}
export function projectDepositBlock(data:DemoState,project:DemoState["projects"][number],now:number){
  const prices=data.properties.filter(p=>p.projectId===project.id).map(p=>p.price);
  return prices.length ? depositBlock(project,Math.min(...prices),now) : "Chưa có căn";
}
