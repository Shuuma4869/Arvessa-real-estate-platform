import type { AgencyAllocation, Property } from "./types";

export function allocationActive(a:AgencyAllocation, now:number) {
  const today = new Date(now+7*3600000).toISOString().slice(0,10);
  return a.status==="ACTIVE" && a.validFrom<=today && today<=a.validUntil;
}

export function projectedCommission(active:AgencyAllocation[], properties:Property[]) {
  return active.reduce((sum,a)=>sum+properties.reduce((total,p)=>
    total+(p.projectId===a.projectId && a.propertyIds.includes(p.id)
      ? Math.round(p.price*a.commissionBps/10000):0),0),0);
}
