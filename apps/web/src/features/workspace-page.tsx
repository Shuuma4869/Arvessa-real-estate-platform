"use client";
import { ProjectGovernance } from "./management/project-governance";
import { WaitlistPanel } from "./reservation/waitlist";
import Link from "next/link";
import { useDemo } from "@/services/store";
import { Scope } from "@/domain/types";
import { EmployeeAgenda } from "./crm/employee-agenda";
import Dashboard from "./crm/dashboard";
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
  BuyerTransactionStepper,
  FinanceReceivablesWorkbench,
  HandoverWarrantyPanel,
  PrivacyDsrPanel,
} from "./enterprise-panels";
export default function WorkspacePage({
  scope,
  module,
  record,
}: {
  scope: Scope;
  module: string;
  record?: string;
}) {
  const { session, sample, switchDataset, data } = useDemo();
  if (module === "dashboard" && session?.role === "hr") {
    const active = data.employees.filter((e) => e.active);
    const paused = data.employees.filter((e) => !e.active);
    const byTeam = Array.from(
      data.employees.reduce((map, emp) => {
        const cur = map.get(emp.team) ?? { active: 0, total: 0 };
        cur.total += 1;
        if (emp.active) cur.active += 1;
        map.set(emp.team, cur);
        return map;
      }, new Map<string, { active: number; total: number }>()),
    );
    const branches = Array.from(
      new Set(data.employees.map((e) => e.branch || "Trụ sở")),
    );
    const staffName = (id: string) =>
      data.employees.find((e) => e.id === id)?.name ?? id;
    const recentTransfers = (data.transfers ?? []).slice(0, 5);
    return (
      <>
        <section className="dashboard-welcome">
          <div>
            <p className="eyebrow">QUẢN TRỊ NHÂN SỰ · TỔ CHỨC &amp; ĐIỀU CHUYỂN</p>
            <h2>Tổng quan tổ chức &amp; nhân sự ARVESSA</h2>
            <p>
              Theo dõi biến động nhân sự, cơ cấu phòng ban, chi nhánh và lịch sử
              chuyển giao hồ sơ khách hàng.
            </p>
          </div>
          <div className="actions">
            <Link className="button" href="/management/teams">
              Đội ngũ và điều chuyển
            </Link>
            <Link className="button secondary" href="/crm/personal">
              Lịch cá nhân
            </Link>
            <button
              type="button"
              className="button secondary"
              onClick={() => switchDataset(!sample)}
            >
              {sample ? "Về dữ liệu chính" : "Nạp Live Ops"}
            </button>
          </div>
        </section>
        <div className="metric-grid">
          <div className="metric">
            <small>Tổng nhân sự</small>
            <strong>{data.employees.length}</strong>
            <span>Hồ sơ trong hệ thống</span>
          </div>
          <div className="metric">
            <small>Đang hoạt động</small>
            <strong>{active.length}</strong>
            <span>Đủ quyền đăng nhập &amp; nhận việc</span>
          </div>
          <div className="metric">
            <small>Tạm dừng</small>
            <strong>{paused.length}</strong>
            <span>Đã khóa tiếp nhận hồ sơ mới</span>
          </div>
          <div className="metric">
            <small>Phòng ban / Chi nhánh</small>
            <strong>
              {byTeam.length} / {branches.length}
            </strong>
            <span>{branches.join(" · ")}</span>
          </div>
        </div>
        <div className="dashboard-grid">
          <section className="panel">
            <div className="panel-header">
              <h2>Cơ cấu theo phòng ban</h2>
              <Link href="/management/teams">Quản lý đội ngũ ↗</Link>
            </div>
            <div className="installment-list">
              {byTeam.map(([teamName, counts]) => (
                <div key={teamName} className="installment-item">
                  <div>
                    <strong>{teamName}</strong>
                    <small>
                      {counts.active} hoạt động / {counts.total} nhân sự
                    </small>
                  </div>
                  <strong>{counts.total}</strong>
                </div>
              ))}
            </div>
          </section>
          <section className="panel">
            <div className="panel-header">
              <h2>Lịch sử chuyển giao gần đây</h2>
              <Link href="/management/teams">Thực hiện chuyển giao ↗</Link>
            </div>
            {recentTransfers.length ? (
              <div className="installment-list">
                {recentTransfers.map((t, i) => (
                  <div key={i} className="installment-item">
                    <div>
                      <strong>
                        {staffName(t.from)} → {staffName(t.to)}
                      </strong>
                      <small>
                        {t.reason} · Thực hiện: {staffName(t.by)} ·{" "}
                        {new Date(t.at).toLocaleString("vi-VN")}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="fine-print">
                Chưa có lượt chuyển giao nào trong phiên này. Mở mục Đội ngũ và
                điều chuyển để bàn giao danh sách khách hàng, cơ hội và lịch hẹn.
              </p>
            )}
          </section>
        </div>
      </>
    );
  }
  if (module === "dashboard")
    return (
      <>
        {scope === "buyer" && <BuyerTransactionStepper />}
        <Dashboard scope={scope} />
      </>
    );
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
