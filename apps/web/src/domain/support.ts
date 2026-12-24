import type { Role, Ticket } from "./types";

// Demo service target. Reopening starts a new period and keeps the original creation date.
export const serviceWindow = 24 * 60 * 60 * 1000;
export const deadline = (ticket: Ticket) => ticket.slaAt ?? ticket.createdAt + serviceWindow;
export const overdue = (ticket: Ticket, now: number) =>
  ticket.status !== "Đã giải quyết" && now >= deadline(ticket);

export function visibleTickets(tickets: Ticket[], actor?: {role: Role; id: string} | null) {
  if (!actor) return [];
  const staff = ["manager", "support", "admin"].includes(actor.role);
  return tickets.filter(t => staff || (actor.role === "buyer" && actor.id === t.customerId))
    .sort((a,b) => Number(a.status === "Đã giải quyết") - Number(b.status === "Đã giải quyết")
      || deadline(a) - deadline(b));
}

export function checkTicketRevision(ticket: Ticket, revision: string) {
  if (revision !== (ticket.revision ?? "1")) throw Error("409 · Phiếu đã thay đổi. Mở lại để xem bản mới.");
}

export function advance(ticket: Ticket) {
  ticket.revision = String(Number(ticket.revision ?? 1) + 1);
}
