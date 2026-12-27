import { contractCode } from "@/domain/format";
import { allocationActive, projectedCommission } from "@/domain/allocations";
import { describe, expect, it } from "vitest";
import { createSeed } from "@/services/mocks/seed";
import { executeCommand } from "@/services/mocks/engine";
import { inOfficeHours, visitInstant } from "@/domain/appointments";
import { buyerDues } from "@/domain/operations";
import { deskScope, leadActivity, periodPredicate } from "@/domain/desk-scope";
import { zoomDelta } from "@/features/spatial/wheel";
import { residenceCoverage } from "@/features/spatial/residence-layout";

const now=Date.parse("2026-12-27T08:00:00+07:00");
const buyer={role:"buyer" as const,id:"buyer-demo"};
const book=(date:string)=>executeCommand(createSeed(now),{type:"save",entity:"appointments",
  values:{date,propertyId:"B0604",customerId:buyer.id,staff:"staff-sales"}},buyer,now);

describe("AG01–AG08 · invariants",()=>{
 it("does not infer a debt from the unallocated bank statement",()=>{
  const state=createSeed(now);
  expect(state.reconciliations?.[0].deltaAmount).toBe(20_000_000);
  expect(buyerDues(state,buyer.id)).toEqual([]);
  const live=executeCommand(state,{type:"reset",confirmed:true,sample:"live-ops"},{role:"admin",id:"staff-admin"},now).state;
  const due=buyerDues(live,buyer.id).find(d=>d.propertyId==="A0204" && d.sequence===1)!;
  expect(due.plannedAmount-due.allocatedAmount).toBe(2_978_000_000);
  expect(live.contracts.find(c=>c.id===due.contractId)?.status).toBe("Đã ký demo");
  expect(live.handovers![0].scheduledDate>=live.receivables![2].dueDate).toBe(true);
 });
 it("rejects stale proofs and duplicate release",()=>{
  const state=createSeed(now);
  const variance=state.reconciliations![0];
  Object.assign(variance,{dueAmount:630000000,receivedAmount:612000000,deltaAmount:18000000});
  const command={type:"reconcile-variance" as const,id:variance.id,action:"confirm-partial" as const,revision:variance.history.length};
  const prepared=executeCommand(state,command,{id:"staff-finance",role:"finance"},now);
  expect(prepared.result.message).toContain("18.000.000");
  expect(()=>executeCommand(prepared.state,{...command,action:"approve-controller"},{id:"staff-finance_controller",role:"finance_controller"},now)).toThrow(/409/);
 });
 it("applies 16 reporting scopes including both edges of the Vietnam quarter",()=>{
  const data=createSeed(now);
  const inQuarter=periodPredicate("q4",now);
  expect(inQuarter(Date.parse("2026-09-30T17:00Z"))).toBe(true);
  expect(inQuarter(Date.parse("2026-12-31T17:00Z"))).toBe(false);
  const week=periodPredicate("7d",now);
  expect(week(Date.parse("2026-12-20T16:59:59Z"))).toBe(false);
  expect(week(Date.parse("2026-12-20T17:00Z"))).toBe(true);
  for(const project of ["","stillwater","cedar","horizon"]){
    for(const period of ["all","7d","30d","q4"] as const){
      const d=deskScope(data,project,period,now);
      expect(d.variances.length).toBe(!project||project==="stillwater"?1:0);
      if(project && project!=="stillwater"){
        expect(d.visits).toEqual([]);
        expect(d.opportunities).toEqual([]);
      }
      if(period!=="all")expect(d.opportunities).toEqual([]);
    }
  }
 });
 it("never joins two clients or two units on a single key",()=>{
   const data=createSeed(now);
   const x=data.appointments[0];
   const lead={...data.leads[0],customerId:x.customerId,propertyId:x.propertyId};
   data.appointments.push({...x,id:"other",customerId:"buyer-Y"},{...x,id:"other-unit",propertyId:"B0604"});
   data.quotes=[x.id,"other","other-unit"].map(visit=>({id:"q-"+visit,visit,buyer:x.customerId,unit:x.propertyId,issued:now,price:200,expires:now+1,version:1,by:x.staff}));
   expect(leadActivity(data,lead,x.staff).visits).toEqual([x]);
   expect(leadActivity(data,lead,x.staff).quotes.map(q=>q.visit)).toEqual([x.id]);
   expect(leadActivity(data,{...lead,customerId:undefined}).quotes).toEqual([]);
   expect(leadActivity(data,lead,"other-staff").visits).toEqual([]);
 });
 it.each(["02:30","08:29","19:31","20:00","20:01"])("blocks %s local",time=>{
   expect(()=>book("2026-12-29T"+time+":00+07:00")).toThrow(/08:30/);
 });
 it("allows both endpoints, checks overlap and canonicalizes the timezone",()=>{
   expect(inOfficeHours("2026-12-29T01:30:00Z")).toBe(true);
   expect(visitInstant("2026-12-29T08:30")).toBe(Date.parse("2026-12-29T01:30Z"));
   for(const t of ["08:30","19:30"])expect(book("2026-12-29T"+t+":00+07:00").state.appointments).toHaveLength(2);
   expect(()=>book("2026-12-28T09:25:00+07:00")).toThrow(/Trùng/);
 });
 it("respects one-bedroom exceptions",()=>{
  const data=createSeed(now);
  for(const id of ["B0201","B0501"]){
    const plan=residenceCoverage(data.properties.find(p=>p.id===id)!);
    expect(plan.layout.rooms.filter(r=>r.kind==="bedroom")).toHaveLength(1);
  }
 });
});
it("AG12 · wheel steps depend on delta and mode, including micro input",()=>{
 expect(zoomDelta({deltaY:1,deltaMode:0})).toBeCloseTo(.035);
 expect(zoomDelta({deltaY:1,deltaMode:1})).toBeCloseTo(.56);
 expect(zoomDelta({deltaY:-100,deltaMode:2})).toBe(-6);
});

describe("E08 · effective agency access",()=>{
  it("ends at midnight in Vietnam even when demo status has not been rotated",()=>{
    const state=createSeed(now);
    const deal=state.agencyAllocations![0];
    deal.validUntil="2026-12-27";
    expect(allocationActive(deal,Date.parse("2026-12-27T16:59:59.999Z"))).toBe(true);
    const expired=Date.parse("2026-12-27T17:00Z");
    expect(allocationActive(deal,expired)).toBe(false);
    expect(()=>executeCommand(state,{type:"agency-allocation",action:"register-lead",
      propertyId:"B0201",leadName:"Khách thử",leadPhone:"0900000001"},
      {role:"agency",id:"staff-agency",agencyId:deal.agencyId},expired)).toThrow(/ủy quyền/);
  });
  it("calculates each contract at its own rate",()=>{
    const d=createSeed(now);
    const active=d.agencyAllocations!.filter(a=>allocationActive(a,now));
    const a=d.properties.find(p=>p.id==="B0201")!,b=d.properties.find(p=>p.id==="C0201")!;
    expect(projectedCommission(active,[a,b])).toBe(Math.round(a.price*.02)+Math.round(b.price*.018));
  });
});

it("keeps contract references separate even when a sequence restarts",()=>{
  const code=contractCode("contract-1798360529072-4");
  expect(code).toMatch(/^HĐ-[0-9A-Z]+-04$/);
  expect(code).not.toBe(contractCode("contract-1798360529073-4"));
  expect(contractCode("HĐ-A0204")).toBe("HĐ-A0204");
});
