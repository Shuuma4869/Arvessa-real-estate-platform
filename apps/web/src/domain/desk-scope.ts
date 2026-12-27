import type { DemoState, Lead, TimelineEvent } from "./types";
import { visitInstant } from "./appointments";

export type PeriodKey = "7d" | "30d" | "q4" | "all";
export function periodPredicate(period: PeriodKey, now: number) {
  const day = 86400000;
  const offset = 7 * 3600000;
  const nextDay = Math.floor((now + offset) / day) * day + day - offset;
  const start = period === "q4" ? Date.parse("2026-10-01T00:00+07:00")
    : nextDay - day * (period === "7d" ? 7 : 30);
  const end = period === "q4" ? Date.parse("2027-01-01T00:00+07:00") : nextDay;
  return (value?: number) => period === "all" || (value !== undefined && value >= start && value < end);
}

export function deskScope(data: DemoState, project: string, period: PeriodKey, now: number, seller?: string) {
  const within = periodPredicate(period, now);
  const properties = data.properties.filter(p=>!project || p.projectId===project);
  const units = new Set(properties.map(p=>p.id));
  const inProject = (id?:string) => !project || (!!id && units.has(id));
  const assigned = (id:string) => !seller || seller===id;
  const activity = (events: TimelineEvent[]) => within(Math.max(...events.map(e=>e.at)));
  const reservations = data.reservations.filter(r=>inProject(r.propertyId));
  const payments = data.payments.filter(p=>reservations.some(r=>r.id===p.reservationId) && within(p.createdAt));
  const proposals = (data.priceProposals ?? []).filter(p=>inProject(p.propertyId) && activity(p.history));
  const approvals = data.approvals.filter(a=>a.status==="PENDING" && activity(a.history) && (!project ||
    units.has(a.recordId) || reservations.some(r=>r.id===a.recordId ||
      data.contracts.some(c=>c.reservationId===r.id && c.id===a.recordId) ||
      data.payments.some(p=>p.reservationId===r.id && p.id===a.recordId))));
  return {
    properties, payments, proposals, approvals,
    holds: reservations.filter(r=>activity(r.history)),
    variances: (data.reconciliations ?? []).filter(v=>inProject(v.propertyId) && activity(v.history)),
    leads: data.leads.filter(l=>assigned(l.assignee) && inProject(l.propertyId) && activity(l.history)),
    visits: data.appointments.filter(a=>assigned(a.staff) && inProject(a.propertyId) && within(visitInstant(a.date))),
    opportunities: data.opportunities.filter(o=>assigned(o.assignee) && inProject(o.propertyId) && within(Date.parse(o.expectedDate.slice(0,10)+"T00:00+07:00"))),
  };
}

export function leadActivity(data: DemoState, lead: Lead, seller?: string) {
  const visits = data.appointments.filter(a=>lead.customerId && lead.propertyId &&
    a.customerId===lead.customerId && a.propertyId===lead.propertyId && (!seller || a.staff===seller));
  const quotes = (data.quotes ?? []).filter(q=>q.buyer===lead.customerId && q.unit===lead.propertyId &&
    visits.some(a=>a.id===q.visit) && (!seller || q.by===seller));
  return {visits, quotes};
}
