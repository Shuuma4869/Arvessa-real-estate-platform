export type HandoverStatus = "NOT_READY" | "SCHEDULED" | "INSPECTED" | "DELIVERED";
export type SnagSeverity = "LOW" | "MEDIUM" | "HIGH";

export interface HandoverSnag {
  id: string;
  room: string;
  note: string;
  severity: SnagSeverity;
  status: "OPEN" | "RESOLVED";
  reportedById: string;
  reportedAt: number;
  resolvedById?: string;
  resolvedAt?: number;
  acceptedAt?: number;
  changes?: {at:number; actor:string; message:string}[];
}

export interface HandoverRecord {
  id: string;
  reservationId: string;
  contractId: string;
  propertyId: string;
  buyerId: string;
  scheduledDate: string;
  assignee?:string;
  status: HandoverStatus;
  snags: HandoverSnag[];
  revision?: number;
  readings?: {water:string; power:string; keys:string; equipment:string};
  deliveredAt?: number;
  warrantyUntil?: number;
}

export const WARRANTY_MONTHS = 24;

export function computeWarrantyUntil(deliveredAtMs: number): number {
  const date = new Date(deliveredAtMs);
  date.setMonth(date.getMonth() + WARRANTY_MONTHS);
  return date.getTime();
}

export const handoverStatusNames: Record<HandoverStatus, string> = {
  NOT_READY: "Chờ đủ điều kiện",
  SCHEDULED: "Đã hẹn bàn giao",
  INSPECTED: "Đang rà soát tồn tại",
  DELIVERED: "Đã bàn giao · Bảo hành 24 tháng",
};
