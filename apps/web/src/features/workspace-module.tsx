"use client";
import { ProjectGovernance } from "./management/project-governance";
import { WaitlistPanel } from "./reservation/waitlist";
import Link from "next/link";
import { Scope } from "@/domain/types";
import { EmployeeAgenda } from "./crm/employee-agenda";
import { Leads, Customers } from "./crm/leads-customers";
import { Pipeline, Inventory } from "./crm/pipeline-inventory";
import {
  Appointments,
  Tasks,
  Support,
  Marketing,
  Contracts,
} from "./crm/work-records";
import { Reports } from "./crm/reports";
import { ReservationList, PaymentList } from "./reservation/reservation";
import { Personal, MyProperties } from "./buyer/personal";
import { Approvals, Teams, Security, Cms } from "./management/management";
import {
  FinanceReceivablesWorkbench,
  HandoverWarrantyPanel,
  PrivacyDsrPanel,
} from "./enterprise-panels";
export default function WorkspaceModule({
  scope,
  module,
  record,
}: {
  scope: Scope;
  module: string;
  record?: string;
}) {
  const reset =
    record && scope === "buyer" ? (
      <Link href={"/buyer/" + module}>Xem tất cả hồ sơ</Link>
    ) : null;
  switch (module) {
    case "leads":
      return <Leads />;
    case "customers":
      return <Customers />;
    case "pipeline":
      return <Pipeline />;
    case "inventory":
      return (
        <>
          {scope === "management" && <ProjectGovernance />}
          <Inventory />
        </>
      );
    case "appointments":
      return <Appointments />;
    case "reservations":
      return (
        <>
          {reset}
          <ReservationList record={record} />
          <WaitlistPanel />
        </>
      );
    case "payments":
      return (
        <>
          {reset}
          <PaymentList record={record} />
          <FinanceReceivablesWorkbench record={record} />
        </>
      );
    case "contracts":
      return (
        <>
          {reset}
          <Contracts record={record} />
          <HandoverWarrantyPanel record={record} />
          {scope === "crm" && <PrivacyDsrPanel legalOnly />}
        </>
      );
    case "tasks":
      return <Tasks />;
    case "support":
      return (
        <>
          <Support />
          {scope === "crm" && <HandoverWarrantyPanel />}
        </>
      );
    case "marketing":
      return <Marketing />;
    case "reports":
      return <Reports />;
    case "personal":
      return (
        <>
          <EmployeeAgenda />
          <Personal />
        </>
      );
    case "profile":
      return (
        <>
          <Personal />
          <PrivacyDsrPanel />
        </>
      );
    case "properties":
      return <MyProperties />;
    case "approvals":
      return <Approvals />;
    case "teams":
      return <Teams />;
    case "security":
      return (
        <>
          <Security />
          <PrivacyDsrPanel />
        </>
      );
    case "cms":
      return <Cms />;
    case "settings":
      return <Cms settings />;
    case "finance":
      return (
        <>
          {reset}
          <PaymentList record={record} />
          <FinanceReceivablesWorkbench record={record} />
          <section style={{ marginTop: 30 }}>
            {reset}
            <Contracts record={record} />
          </section>
        </>
      );
    default:
      return null;
  }
}
