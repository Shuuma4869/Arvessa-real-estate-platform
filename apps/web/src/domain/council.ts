import type { DemoState, Role } from "./types";
import { checkedVnd } from "./inventory";

export const cutover = Date.parse("2027-07-01T00:00:00+07:00");
type Finding = "sample" | "missing" | "unreviewed";
export type SaleFile = {
  seller: "developer" | "unknown";
  type: "off-plan" | "unknown";
  scope: string;
  revision: number;
  effective: number;
  source: string;
  reviewer: string;
  disclosure: Finding;
  eligibility: Finding;
};
export function demoFile(scope: string): SaleFile {
  return {
    seller: "developer",
    type: "off-plan",
    scope,
    revision: 1,
    effective: Date.parse("2026-01-01T00:00:00+07:00"),
    source: "Hồ sơ tình huống mô phỏng 01",
    reviewer: "staff-legal",
    disclosure: "sample",
    eligibility: "sample",
  };
}
export function checkDeposit(
  file: SaleFile | undefined,
  scope: string,
  price: number,
  paid: number,
  amount: number,
  now: number,
) {
  if (
    !file ||
    file.scope !== scope ||
    file.seller !== "developer" ||
    file.type !== "off-plan" ||
    file.disclosure !== "sample" ||
    file.eligibility !== "sample" ||
    !file.reviewer ||
    !file.source ||
    !file.revision ||
    !Number.isFinite(file.effective) ||
    file.effective > now
  )
    throw Error(
      "422 · Chưa đủ hồ sơ mô phỏng. Liên hệ pháp chế, vẫn có thể đặt lịch.",
    );
  if (now >= cutover)
    throw Error(
      file.effective < cutover
        ? "422 · Cần rà soát chuyển tiếp trước khi thu."
        : "422 · Chưa có quy tắc cho hồ sơ mới.",
    );
  checkedVnd(price, 1);
  checkedVnd(paid);
  checkedVnd(amount, 1);
  if (paid + amount > Math.floor(price / 20))
    throw Error("422 · Tổng cọc mô phỏng vượt 5% giá trong thỏa thuận.");
}
export type PreferenceEvent = {
  buyer: string;
  at: number;
  channel: "email" | "sms" | "analytics";
  purpose: "marketing" | "service" | "analytics";
  notice: "v5.1";
  method: "profile";
  allow: boolean;
};
export function mayEmail(data: DemoState, id: string) {
  const event = data.choices?.find(
    (e) => e.buyer === id && e.purpose === "marketing" && e.channel === "email",
  );
  return (
    event?.allow === true &&
    event.notice === "v5.1" &&
    event.method === "profile" &&
    Number.isFinite(event.at)
  );
}
export function mayChannel(
  data: DemoState,
  id: string,
  channel: PreferenceEvent["channel"],
  purpose: PreferenceEvent["purpose"],
) {
  const event = data.choices?.find(
    (e) => e.buyer === id && e.purpose === purpose && e.channel === channel,
  );
  return (
    event?.allow === true &&
    event.notice === "v5.1" &&
    event.method === "profile" &&
    Number.isFinite(event.at)
  );
}
export type VisitStep = {
  version: number;
  by: Role;
  at: number;
  staff: string;
  date: string;
  status: string;
  propertyId: string;
};
export type TechAccess = {
  id: string;
  requester: string;
  reason: string;
  reviewer?: string;
  until?: number;
  state: "pending" | "rejected" | "granted" | "revoked";
};
export type Quote = {
  id: string;
  visit: string;
  version: number;
  unit: string;
  buyer: string;
  issued: number;
  price: number;
  expires: number;
  decision?: "yes" | "no";
  by: string;
};
export function quoteState(q: Quote, price: number, now: number) {
  if (q.decision === "no") return "Đã từ chối";
  if (q.expires <= now) return "Hết hiệu lực";
  if (q.price !== price) return "Giá đã đổi";
  return q.decision ? "Đã chấp thuận" : "Chờ phản hồi";
}
