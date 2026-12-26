"use client";
import {openOpportunity, projectDepositBlock} from "@/domain/operations";
import { useState } from "react";
import Link from "next/link";
import { Action } from "@/components/ui";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { activeStaff } from "@/domain/staff";
import { useDemo } from "@/services/store";
import { dateTime, money } from "@/domain/format";
import { mayEmail, quoteState } from "@/domain/council";

import {canApprove} from "@/domain/permissions";
import { overdue, visibleTickets } from "@/domain/support";
import { appointmentInScope } from "@/domain/appointments";
import { useNow } from "@/lib/use-now";
import type { Command } from "@/services/contracts/commands";
import "./council-board.css";

export function CouncilBoard({ module }: { module: string }) {
  const { session, data, run, login } = useDemo();
  const now = useNow();
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  if (!session||session.role==="hr") return null;
  const { role, id } = session;
  const tech = data.technical;
  const access = tech?.state === "granted" && (tech.until ?? 0) > now;
  const buyer = role === "buyer";
  const active = data.choices?.find((item) => item.buyer === id);
  const units = data.properties;
  const appointments = data.appointments
    .filter((a) => appointmentInScope(a, session))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const deals =
    data.quotes?.filter((q) =>
      buyer ? q.buyer === id : q.by === id || role === "manager",
    ) ?? [];
  const late = visibleTickets(data.tickets, session).filter(t => overdue(t, now));
  const cases = data.payments.filter(
    (p) => p.status === "VERIFICATION" || p.status === "REFUND_APPROVED",
  );
  const titleMap: Partial<Record<typeof role, string>> = {
    buyer: "Lịch xem & báo giá",
    sales: "Lịch phụ trách",
    support: "Tiếp nhận & đổi lịch",
    manager: "Nguồn lịch xem & ngoại lệ",
    executive: "Điều phối lịch & ngoại lệ dự án",
    legal: "Hồ sơ trước khi thu cọc",
    finance: "Đối soát & hoàn tiền",
    finance_controller: "Hàng chờ phê duyệt kiểm soát tài chính",
    leader: "Phân bổ lịch xem đội ngũ",
    marketing: "Chiến dịch & nguồn khách",
    crm_coordinator: "Hồ sơ trùng & phân bổ CRM",
    product_pricing: "Phiên bản bảng giá & sản phẩm",
    sales_admin: "Lệnh giữ căn & giỏ mở bán",
    channel_manager: "Phân giỏ đại lý & hoa hồng kênh",
    agency: "Hồ sơ khách & giỏ ủy quyền",
    admin: "Quyền hỗ trợ kỹ thuật",
    platform: "Tổ chức & dịch vụ",
  };
  const title = titleMap[role] ?? "Bảng điều phối mô phỏng";
  async function send(c: Command) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const r = await run(c);
      setMessage(r.message);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Chưa lưu được. Thử lại.");
    } finally {
      setBusy(false);
    }
  }
  const action = (label: string, c: Command) => (
    <button type="button" disabled={busy} onClick={() => send(c)}>
      {label}
    </button>
  );
  const day = (n: number) =>
    new Date(n + 7 * 3600000).toISOString().slice(0, 10);
  const pending = appointments.filter((a) =>
    ["Chờ xác nhận", "Đã xác nhận"].includes(a.status),
  );
  const upcoming = pending.find(a => Date.parse(a.date) >= now);
  const approvals = data.approvals.filter(
    (a) =>
      a.status === "PENDING" &&
      (role === "finance"
        ? ["adjustment", "refund"].includes(a.kind)
        : a.kind === "contract"),
  );
  const roleFocusMap: Partial<Record<typeof role, [string, string][]>> = {
    buyer: [
      ["Yêu thích", `${data.favorites.length} căn`],
      ["Lịch mở", `${pending.length}`],
      ["Báo giá", `${deals.length}`],
    ],
    executive: [
      ["Dự án", `${data.projects.length}`],
      ["Chờ duyệt vượt hạn mức", `${(data.priceProposals ?? []).filter((p) => p.status === "LEGAL_CHECKED").length}`],
      ["Chênh lệch thu", `${(data.reconciliations ?? []).filter((r) => r.status === "PENDING_RECONCILIATION").length}`],
    ],
    sales: [
      ["Lịch hôm nay", `${pending.filter((a) => day(Date.parse(a.date)) === day(now)).length}`],
      ["Cơ hội mở", `${data.opportunities.filter((o) => o.assignee === id && openOpportunity(o)).length}`],
      ["Báo giá", `${deals.length}`],
    ],
    leader: [
      ["Lịch đội ngũ", `${pending.length}`],
      ["Chờ duyệt", `${data.approvals.filter((a) => a.status === "PENDING"&&canApprove(role,a.kind)).length}`],
      ["Nhân sự Sales", `${data.employees.filter((e) => e.role === "sales" && e.active).length}`],
    ],
    marketing: [
      ["Chiến dịch", `${data.campaigns.length}`],
      ["Khách hợp lệ", `${data.leads.filter((l) => l.consentMarketing !== false).length}`],
      ["Rút đồng ý", `${data.leads.filter((l) => l.consentMarketing === false).length}`],
    ],
    crm_coordinator: [
      ["Hồ sơ trùng mở", `${(data.leadDuplicates ?? []).filter((d) => d.status === "OPEN").length}`],
      ["Tổng khách tiềm năng", `${data.leads.length}`],
      ["Lịch mở", `${pending.length}`],
    ],
    product_pricing: [
      ["Đề xuất giá", `${(data.priceProposals ?? []).length}`],
      ["Chờ pháp chế", `${(data.priceProposals ?? []).filter((p) => p.status === "DRAFT").length}`],
      ["Căn trống", `${units.filter((u) => u.availability === "AVAILABLE").length}`],
    ],
    sales_admin: [
      ["Giá chờ mở giỏ", `${(data.priceProposals ?? []).filter((p) => p.status === "APPROVED").length}`],
      ["Đang giữ căn", `${data.reservations.filter((r) => r.status === "TEMPORARILY_HELD").length}`],
      ["Căn trống", `${units.filter((u) => u.availability === "AVAILABLE").length}`],
    ],
    channel_manager: [
      ["Giỏ đại lý mở", `${(data.agencyAllocations ?? []).filter((a) => a.status === "ACTIVE").length}`],
      ["Tranh chấp nguồn", `${(data.leadDuplicates ?? []).filter((d) => d.status === "OPEN").length}`],
      ["Đại lý đối tác", "2"],
    ],
    support: [
      ["Phiếu mở", `${visibleTickets(data.tickets, session).filter((t) => t.status !== "Đã giải quyết").length}`],
      ["Quá hạn SLA", `${late.length}`],
      ["Bàn giao", `${(data.handovers ?? []).length}`],
    ],
    legal: [
      ["Dự án mở cọc", `${data.projects.filter((p) => !projectDepositBlock(data,p,now)).length}/${data.projects.length}`],
      ["Hợp đồng duyệt", `${approvals.length}`],
      ["DSR mở", `${(data.privacyRequests ?? []).filter((r) => r.status === "OPEN").length}`],
    ],
    finance: [
      ["Chờ đối soát", `${cases.length + (data.reconciliations ?? []).filter((r) => r.status === "PENDING_RECONCILIATION").length}`],
      ["Chờ duyệt", `${approvals.length}`],
      ["Hoa hồng", `${(data.commissions ?? []).length}`],
    ],
    finance_controller: [
      ["Chờ kiểm soát", `${approvals.length + (data.reconciliations ?? []).filter((r) => r.status === "PARTIAL_CONFIRMED" && !r.approvedBy).length}`],
      ["Hạn mức duyệt", "1 tỷ ₫"],
      ["Maker-Checker", "Bắt buộc"],
    ],
    manager: [
      ["Căn trống", `${units.filter((u) => u.availability === "AVAILABLE").length}/${units.length}`],
      ["Chờ duyệt", `${data.approvals.filter((a) => a.status === "PENDING"&&canApprove(role,a.kind)).length}`],
      ["SLA trễ", `${late.length}`],
    ],
    admin: [
      ["Yêu cầu quyền", `${(data.accessRequests ?? []).filter((r) => r.status === "PENDING").length}`],
      ["Đồng hồ", data.demoClock?.label ?? "Thực"],
      ["Nhật ký", `${data.audit.length}`],
    ],
    agency: [
      ["Giỏ ủy quyền", `${(data.agencyAllocations ?? []).filter((a) => a.agencyId === session.agencyId && a.status === "ACTIVE").reduce((n, a) => n + a.propertyIds.length, 0)} căn`],
      ["Khách đại lý", `${data.leads.filter((l) => l.agencyId === session.agencyId).length}`],
      ["Phạm vi", session.agencyId ?? "Cố định"],
    ],
    platform: [
      ["Chính", "Hoạt động"],
      ["Sandbox 02", data.labWorkspace?.paused ? "Tạm dừng" : "Hoạt động"],
      ["Hỗ trợ 15p", access ? "Đang mở" : tech?.state === "pending" ? "Chờ duyệt" : "Đóng"],
    ],
  };
  const roleFocus = roleFocusMap[role] ?? [["Vai trò", role]];
  return (
    <section className="casebook" data-role={role}>
      <header>
        <div>
          <small>ARVESSA　/　VẬN HÀNH MÔ PHỎNG</small>
          <h2>{module === "profile" ? "Quyền riêng tư" : title}</h2>
          <div className="role-focus-pills" aria-label="Tóm tắt vai trò">
            {roleFocus.map(([k, v]) => (
              <span key={k}>
                {k}: <b>{v}</b>
              </span>
            ))}
          </div>
        </div>
        {["finance", "finance_controller", "legal", "sales", "agency"].includes(role) && (
          <button onClick={() => {
            const choices = activeStaff(data.employees, role);
            const next = choices[(choices.findIndex(e=>e.id===id)+1)%choices.length];
            if (next && next.id !== id) login(role,next.id);
            else useDemo.getState().notify("Không có nhân viên khác đang hoạt động trong vai này.");
          }}>
            {session.name} · Đổi nhân viên
          </button>
        )}
      </header>
      {role === "admin" && (
        <details className="rehearse">
          <summary>Tình huống trình diễn · {data.rehearsal ?? "Dữ liệu ban đầu"}</summary>
          <p>{useDemo.getState().sample?"Xác nhận sẽ thay toàn bộ dữ liệu mẫu trong thẻ này.":"Xác nhận sẽ thay toàn bộ dữ liệu chính của các thẻ cùng trình duyệt. Dùng Live Ops trên thanh công cụ để mở riêng."}</p>
          <div className="case-row">
            {([["live-ops","Vận hành đầy đủ"],["missing","Thiếu hồ sơ"],["difference","Lệch 1 triệu đồng"],["refund","Chờ duyệt hoàn"],["support","Phiếu hỗ trợ A0302"]] as const).map(([sample, label]) =>
              <Action key={sample} confirm label={"Nạp mẫu · " + label} action={() => run({type:"reset", confirmed:true, sample})} />
            )}
            <Action confirm label="Trở về dữ liệu ban đầu" action={()=>run({type:"reset",confirmed:true})}/>
          </div>
        </details>
      )}
      {(role === "manager" || role === "support") && (
        <div className="case-row">
          <Link href="/crm/support">Phiếu hỗ trợ quá hạn · {late.length} <ArrowUpRight size={16}/></Link>
          {late.length > 0 && <small>Ưu tiên xử lý · {late[0].title}</small>}
        </div>
      )}
      {buyer && module === "profile" ? (
        <>
          <p>
            Email giới thiệu dự án · Thông báo v5.1 ·{" "}
            {active
              ? mayEmail(data, id)
                ? "Đã đồng ý"
                : "Đã rút"
              : "Chưa ghi nhận"}
            . Lựa chọn không ảnh hưởng đến lịch xem và chăm sóc.
          </p>
          {action(
            mayEmail(data, id) ? "Rút đồng ý tiếp thị" : "Đồng ý nhận email",
            { type: "choice", allow: !mayEmail(data, id) },
          )}
          {data.choices
            ?.filter((e) => e.buyer === id)
            .map((e, i) => (
              <p key={i}>
                {dateTime(e.at)} · {e.allow ? "Đồng ý" : "Rút lại"} · Email ·{" "}
                {e.notice}
              </p>
            ))}
        </>
      ) : role === "platform" || role === "admin" ? (
        <>
          <p>ARVESSA Demo · Dữ liệu cục bộ · {useDemo.getState().sample?"Live Ops":"Phiên chính"}</p>
          {role==="platform" && <section className="panel">
            <h3>Sandbox 02 · Tổ chức thử nghiệm</h3>
            {data.labWorkspace?.paused&&<p>Dịch vụ thử đã dừng. Khôi phục để tiếp tục mô phỏng. Phiên chính vẫn hoạt động.</p>}
            <p role="status">Dịch vụ mô phỏng · {data.labWorkspace?.paused?"Tạm dừng":"Đang hoạt động"}</p>
            <Action confirm label={data.labWorkspace?.paused?"Khôi phục dịch vụ thử":"Tạm dừng dịch vụ thử"} action={()=>run({
              type:"lab-service", workspace:"sandbox-02", paused:!data.labWorkspace?.paused,revision:data.labWorkspace?.events.length??0
            })}/>
            <details><summary>Nhật ký kỹ thuật · {data.labWorkspace?.events.length??0}</summary>
              {data.labWorkspace?.events.map((e,i)=><p key={i}>{dateTime(e.at)} · {e.paused?"Tạm dừng":"Khôi phục"}</p>)}
            </details>
          </section>}
          <h3>Hỗ trợ phiên chính</h3>
          <p>
            {tech
              ? tech.reason +
                " · " +
                {
                  pending: "Chờ quản trị viên",
                  granted: access
                    ? "Có hiệu lực tới " + dateTime(tech.until!)
                    : "Đã hết hạn",
                  rejected: "Đã từ chối",
                  revoked: "Đã thu hồi",
                }[tech.state]
              : "Chưa có yêu cầu hỗ trợ."}
          </p>
          {role === "platform" &&
            tech?.state !== "pending" &&
            !access &&
            action("Yêu cầu hỗ trợ 15 phút", {
              type: "support-access",
              action: "request",
              reason: "Kiểm tra khả năng lưu và cấu hình hiển thị",
            })}
          {role === "admin" && tech?.state === "pending" && (
            <>
              {action("Cấp 15 phút", {
                type: "support-access",
                action: "grant",
                id: tech.id,
              })}
              {action("Từ chối", {
                type: "support-access",
                action: "reject",
                id: tech.id,
              })}
            </>
          )}
          {role === "admin" &&
            access &&
            action("Thu hồi", {
              type: "support-access",
              action: "revoke",
              id: tech?.id,
            })}
          {access && (
            <p>
              Giao diện {data.preferences.theme} ·{" "}
              {data.preferences.reducedMotion
                ? "Giảm chuyển động"
                : "Chuyển động chuẩn"}{" "}
              ·{" "}
              {useDemo.getState().storageWarning
                ? "Có cảnh báo lưu"
                : "Không có cảnh báo lưu"}
            </p>
          )}
        </>
      ) : role === "legal" || role === "finance" ? (
        <>
          {role === "legal" ? (
            data.projects.map((p) => (
              <div className="case-row" key={p.id}>
                <strong>{p.name}</strong>
                <span>
                  {p.file && "Bản " + p.file.revision + " · "}
                  {projectDepositBlock(data,p,now) || "Đủ dữ liệu giả lập"}
                </span>
                <details><summary>Kiểm tra hồ sơ</summary>
                  {p.file?<><p>{p.file.source} · Hiệu lực {dateTime(p.file.effective)}</p>
                    <p>Công bố · {p.file.disclosure==="sample"?"Có tài liệu mẫu":"Chưa xác minh"}</p>
                    <p>Điều kiện thu · {projectDepositBlock(data,p,now)||"Có hồ sơ mô phỏng"}</p></>:<p>Chưa có tài liệu. Chưa thể thu cọc.</p>}
                </details>
                {p.file &&
                  action(
                    p.file.eligibility === "sample"
                      ? "Đánh dấu thiếu"
                      : "Khôi phục mẫu",
                    {
                      type: "file",
                      project: p.id,
                      complete: p.file.eligibility !== "sample",
                    },
                  )}
              </div>
            ))
          ) : (
            <Link href="/crm/payments">
              {cases.length} khoản chờ xử lý · Xem giao dịch{" "}
              <ArrowUpRight size={15} />
            </Link>
          )}
          <Link href="/management/approvals">
            {approvals.length} yêu cầu đang chờ · Mở phê duyệt{" "}
            <ArrowUpRight size={15} />
          </Link>
        </>
      ) : (
        <>
          <p>
            {pending.filter((a) => day(Date.parse(a.date)) === day(now)).length}{" "}
            lịch hôm nay · {pending.length} lịch đang mở · Giờ Việt Nam
          </p>
          {role === "leader" &&
            (() => {
              const leaderTeam = data.employees.find(
                (e) => e.id === session?.id,
              )?.team;
              return data.employees
                .filter(
                  (e) =>
                    e.active &&
                    e.role === "sales" &&
                    (!leaderTeam || e.team === leaderTeam),
                )
                .map((e) => (
                  <div key={e.id} className="case-row">
                    {e.name}
                    <meter
                      min="0"
                      max={pending.length || 1}
                      value={pending.filter((a) => a.staff === e.id).length}
                    />
                    {pending.filter((a) => a.staff === e.id).length} lịch
                  </div>
                ));
            })()}
          {buyer && upcoming && <div className="case-row">
            <strong>Lịch gần nhất · {upcoming.propertyId}</strong>
            <time>{dateTime(upcoming.date)}</time><span>{upcoming.status}</span>
            <Link href={"/buyer/appointments?visit="+encodeURIComponent(upcoming.id)}>Chi tiết lịch gần nhất <ArrowUpRight size={16}/></Link>
          </div>}
          <details>
            <summary>
              <ChevronDown size={16} /> Tra cứu {appointments.length} lịch theo
              giờ
            </summary>
            {appointments.map((a) => {
              const unit = units.find((u) => u.id === a.propertyId);
              return (
                <div key={a.id} className="case-row">
                  <time>{dateTime(a.date)}</time>
                  <span>
                    {a.propertyId} ·{" "}
                    {data.visitSources?.[a.id]
                      ? "360° / " + data.visitSources[a.id]
                      : "Lịch xem"}{" "}
                    · {a.status}
                  </span>
                  <Link
                    href={
                      "/" +
                      (buyer ? "buyer" : "crm") +
                      "/appointments?visit=" +
                      encodeURIComponent(a.id)
                    }
                  >
                    Mở lịch <ArrowUpRight size={14} />
                  </Link>
                  {role === "sales" &&
                    a.status === "Đã hoàn thành" &&
                    unit?.availability === "AVAILABLE" &&
                    action("Báo giá 24 giờ · " + money(unit.price), {
                      type: "quote",
                      visit: a.id,
                      price: unit.price,
                      key: "quote-" + a.id + "-" + deals.length,
                    })}
                </div>
              );
            })}
            {!appointments.length && (
              <Link href={buyer ? "/discover" : "/crm/appointments"}>
                {buyer ? "Tìm căn" : "Mở sổ lịch"}
              </Link>
            )}
          </details>
          {deals.map((q, i) => {
            const unit = units.find((u) => u.id === q.unit);
            const status = deals
              .slice(0, i)
              .some((v) => v.unit === q.unit && v.buyer === q.buyer)
              ? "Bản cũ"
              : quoteState(q, unit?.price ?? 0, now);
            return (
              <div key={q.id} className="case-row">
                <strong>
                  {q.unit} · Bản {q.version} · {money(q.price)}
                </strong>
                <span>
                  {status} · Hạn {dateTime(q.expires)}
                </span>
                {buyer && status === "Chờ phản hồi" && (
                  <>
                    {action("Chấp thuận", {
                      type: "answer",
                      id: q.id,
                      decision: "yes",
                    })}
                    {action("Từ chối", {
                      type: "answer",
                      id: q.id,
                      decision: "no",
                    })}
                  </>
                )}
                {buyer && status === "Đã chấp thuận" && (
                  <Link href={"/properties/" + q.unit}>Mở căn</Link>
                )}
              </div>
            );
          })}
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
