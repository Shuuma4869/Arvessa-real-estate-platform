"use client";
import { openOpportunity, funnel } from "@/domain/operations";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Wallet,
  Layers,
  Server,
  Activity,
  Award,
  FileCheck2,
  Clock,
} from "lucide-react";
import { useDemo } from "@/services/store";
import { isHttpApiEnabled } from "@/services/adapters";
import { useNow } from "@/lib/use-now";
import { propertyVisual } from "@/lib/visual-assets";
import { checkDeposit } from "@/domain/council";
import { canApprove } from "@/domain/permissions";
import { deadline } from "@/domain/support";
import { buyerJourney, fundTotals } from "@/domain/operations";
import { compactMoney, money } from "@/domain/format";
import { balance, confirmed } from "@/domain/payment-balance";
import { statusNames } from "@/domain/reservation";
import { roleNames, roles, Scope } from "@/domain/types";

function HealthPingBadge() {
  const [status, setStatus] = useState<{
    ok: boolean;
    latency: number;
    version?: string;
  } | null>(null);
  useEffect(() => {
    const start = performance.now();
    fetch("/api/v1/health", { cache: "no-store" })
      .then((r) =>
        r
          .json()
          .then((d) => ({
            ok: r.ok,
            latency: Math.round(performance.now() - start),
            version: d.version,
          })),
      )
      .then(setStatus)
      .catch(() => setStatus({ ok: false, latency: 0 }));
  }, []);
  return (
    <div className="exec-health-pill" role="status">
      <Activity size={14} />
      <span>
        API Gateway v{status?.version ?? "4.0.0"}:{" "}
        <b>
          {status
            ? status.ok
              ? `OK · ${status.latency} ms`
              : "Offline"
            : "Đang kiểm tra…"}
        </b>
      </span>
    </div>
  );
}

export function RoleExecutiveDeck({ scope }: { scope: Scope }) {
  const { data, session, journey } = useDemo();
  const now = useNow();
  const role = session?.role || "buyer";
  const units = data.properties;
  const available = units.filter((u) => u.availability === "AVAILABLE").length;
  const held = units.filter((u) => u.availability === "HELD").length;
  const reserved = units.filter((u) => u.availability === "RESERVED").length;
  const sold = units.filter((u) => u.availability === "SOLD").length;

  if (scope === "buyer" || role === "buyer") {
    const { res, progress: progressPct } = buyerJourney(
      data,
      session?.id ?? "",
      journey,
    );
    const unit = units.find((u) => u.id === res?.propertyId);
    if (!res || !unit)
      return (
        <section className="panel">
          <h2>Chưa có hồ sơ giữ căn</h2>
          <Link href="/discover">Khám phá dự án</Link>
        </section>
      );
    const r = 34;
    const circ = 2 * Math.PI * r;
    const paidTotal = data.payments
      .filter((p) => res && p.reservationId === res.id && confirmed(p))
      .reduce((s, p) => s + balance(p), 0);
    return (
      <section
        className="exec-deck exec-buyer"
        aria-label="Tổng quan căn hộ khách hàng"
      >
        <div className="exec-buyer-photo">
          <img src={propertyVisual(unit)} alt={`Phối cảnh ${unit?.id}`} />
          <span className="exec-chip-gold">
            {unit?.id || "A0302"} · Tầng {unit?.floor || 3}
          </span>
        </div>
        <div className="exec-buyer-body">
          <p className="eyebrow">
            HỒ SƠ · {data.projects.find((p) => p.id === unit.projectId)?.name}
          </p>
          <h3>{unit?.name || "Residence A0302"}</h3>
          <p className="exec-buyer-spec">
            {unit?.area} m² · {unit?.beds} phòng ngủ · Hướng {unit?.direction} ·{" "}
            {compactMoney(res.price)}
          </p>
          <div className="exec-buyer-stats">
            <div>
              <small>Đã xác nhận (demo)</small>
              <strong>{compactMoney(paidTotal)}</strong>
            </div>
            <div>
              <small>Yêu thích</small>
              <strong>{data.favorites.length} căn</strong>
            </div>
            <div>
              <small>Lịch tham quan</small>
              <strong>
                {
                  data.appointments.filter(
                    (a) =>
                      a.customerId === session?.id &&
                      a.propertyId === unit.id &&
                      a.status !== "Đã hủy",
                  ).length
                }{" "}
                lịch
              </strong>
            </div>
          </div>
          <div className="exec-progress-row">
            <svg
              width="84"
              height="84"
              viewBox="0 0 84 84"
              className="exec-ring"
              aria-label={`Tiến độ ${progressPct}%`}
            >
              <circle
                cx="42"
                cy="42"
                r={r}
                fill="none"
                stroke="rgba(17,20,24,.1)"
                strokeWidth="7"
              />
              <circle
                cx="42"
                cy="42"
                r={r}
                fill="none"
                stroke="#c6a15b"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={circ * (1 - progressPct / 100)}
                transform="rotate(-90 42 42)"
              />
              <text
                x="42"
                y="47"
                textAnchor="middle"
                className="exec-ring-label"
              >
                {progressPct}%
              </text>
            </svg>
            <div className="exec-buyer-actions">
              <strong>
                {res
                  ? `Hồ sơ giữ chỗ: ${statusNames[res.status] ?? res.status}`
                  : "Sẵn sàng đặt lịch tham quan riêng"}
              </strong>
              <div className="exec-link-row">
                <Link
                  href={
                    "/explorer?project=" + unit.projectId + "&unit=" + unit.id
                  }
                >
                  Vị trí 3D <ArrowUpRight size={14} />
                </Link>
                <Link href={`/properties/${unit?.id || "A0302"}`}>
                  Hồ sơ căn <ArrowUpRight size={14} />
                </Link>
                <Link href={"/finance?price=" + res.price}>
                  Dự tính khoản vay <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (role === "sales") {
    const stages = funnel;
    const myOpps = data.opportunities.filter((o) => o.assignee === session?.id);
    const counts = stages.map(
      (st) => myOpps.filter((o) => o.stage === st).length,
    );
    const maxC = Math.max(1, ...counts);
    const openVal = myOpps
      .filter((o) => openOpportunity(o))
      .reduce((s, o) => s + o.amount, 0);
    const estComm = Math.round(openVal * 0.01 * 0.6);
    const hotLeads = data.leads
      .filter((l) => l.assignee === session?.id)
      .slice(0, 3);
    return (
      <section
        className="exec-deck exec-double"
        aria-label="Phễu chuyển đổi kinh doanh"
      >
        <div className="exec-split">
          <div>
            <p className="eyebrow">PHỄU CHUYỂN ĐỔI · SALES PIPELINE</p>
            <h3>Hiệu suất cơ hội theo giai đoạn</h3>
            <svg
              viewBox="0 0 420 212"
              className="exec-svg"
              role="img"
              aria-label="Biểu đồ phễu cơ hội"
            >
              {stages.map((st, idx) => {
                const y = 10 + idx * 28;
                const w = Math.max(0, (counts[idx] / maxC) * 280);
                const fill =
                  idx === stages.length - 1
                    ? "#15803d"
                    : idx >= 2
                      ? "#c6a15b"
                      : "#52657a";
                return (
                  <g key={st}>
                    <text x="0" y={y + 15} className="svg-label">
                      {st}
                    </text>
                    <rect
                      x="92"
                      y={y}
                      width={w}
                      height="20"
                      rx="6"
                      fill={fill}
                      opacity={0.92}
                    />
                    <text x={92 + w + 10} y={y + 15} className="svg-val">
                      {counts[idx]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="exec-side-kpi">
            <span className="exec-icon-box">
              <Award size={18} />
            </span>
            <small>Hoa hồng dự kiến (60%)</small>
            <strong>{compactMoney(estComm)}</strong>
            <small style={{ opacity: 0.7 }}>
              Trên tổng {compactMoney(openVal)} cơ hội mở
            </small>
            <Link href="/crm/pipeline">
              Mở bảng Kanban <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
        <div className="exec-sub-strip">
          <div className="exec-mini-list">
            <strong>Lead ưu tiên hôm nay</strong>
            {hotLeads.map((l) => (
              <span key={l.id}>
                <b>{l.name}</b> · {l.status}
              </span>
            ))}
          </div>
          <div className="exec-quick-links">
            <Link href="/crm/leads">Mở Leads ↗</Link>
            <Link href="/crm/inventory">Bảng hàng tháp ↗</Link>
            <Link href="/showroom">Dẫn khách 3D ↗</Link>
          </div>
        </div>
      </section>
    );
  }

  if (role === "leader") {
    const group = data.employees.find((e) => e.id === session?.id)?.team;
    const count = (id: string) =>
      data.leads.filter((l) => l.assignee === id).length;
    const team = data.employees
      .filter((e) => e.active && e.team === group && e.role === "sales")
      .sort(
        (a, b) =>
          count(b.id) - count(a.id) || a.name.localeCompare(b.name, "vi"),
      );
    const pendingAppr = data.approvals.filter(
      (a) => a.status === "PENDING" && canApprove(role, a.kind),
    ).length;
    return (
      <section
        className="exec-deck exec-split"
        aria-label="Điều phối tải công việc đội ngũ"
      >
        <div>
          <p className="eyebrow">ĐIỀU PHỐI ĐỘI NGŨ</p>
          <h3>Số khách tiềm năng theo người phụ trách</h3>
          <div className="exec-bar-list">
            {team.map((emp, i) => {
              const lc = data.leads.filter((l) => l.assignee === emp.id).length;
              const pct = (lc * 100) / Math.max(1, count(team[0].id));
              return (
                <div key={emp.id} className="exec-bar-row">
                  <span>
                    #{i + 1} · {emp.name}
                  </span>
                  <div className="exec-bar-track">
                    <i style={{ width: `${pct}%` }} />
                  </div>
                  <b>{lc} lead</b>
                </div>
              );
            })}
          </div>
          <div className="exec-inline-meta">
            <span>
              <Clock size={13} /> Việc mở trong nhóm{" "}
              <b>
                {
                  data.tasks.filter(
                    (t) =>
                      team.some((e) => e.id === t.assignee) &&
                      t.status !== "Hoàn thành",
                  ).length
                }
              </b>
            </span>
            <span>
              <CheckCircle2 size={13} /> Chờ bạn duyệt: <b>{pendingAppr}</b>
            </span>
          </div>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box">
            <Layers size={18} />
          </span>
          <small>Chuyên viên hoạt động</small>
          <strong>{team.length}</strong>
          <Link href="/management/teams">
            Điều phối đội ngũ <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    );
  }

  if (role === "support") {
    const open = data.tickets.filter(
      (t) => t.status !== "Đã giải quyết",
    ).length;
    const closed = data.tickets.filter(
      (t) => t.status === "Đã giải quyết" && t.resolvedAt != null,
    );
    const resolvedPct = closed.length
      ? Math.round(
          (closed.filter((t) => t.resolvedAt! <= deadline(t)).length * 100) /
            closed.length,
        )
      : 0;
    const rated = data.tickets.filter((t) => t.rating > 0);
    const r = 36;
    const circ = 2 * Math.PI * r;
    const snags = (data.handovers ?? []).reduce(
      (s, h) => s + (h.snags?.filter((s) => s.status === "OPEN").length ?? 0),
      0,
    );
    return (
      <section
        className="exec-deck exec-split"
        aria-label="Hiệu suất SLA chăm sóc khách hàng"
      >
        <div className="exec-gauge-wrap">
          <svg
            width="96"
            height="96"
            viewBox="0 0 96 96"
            aria-label={`Đúng hạn trên ${closed.length} phiếu có mốc đóng`}
          >
            <circle
              cx="48"
              cy="48"
              r={r}
              fill="none"
              stroke="rgba(17,20,24,.1)"
              strokeWidth="8"
            />
            <circle
              cx="48"
              cy="48"
              r={r}
              fill="none"
              stroke="#15803d"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - resolvedPct / 100)}
              transform="rotate(-90 48 48)"
            />
            <text x="48" y="53" textAnchor="middle" className="exec-ring-label">
              {closed.length ? resolvedPct + "%" : "—"}
            </text>
          </svg>
          <div>
            <p className="eyebrow">CHĂM SÓC KHÁCH HÀNG · SLA</p>
            <h3>Tỷ lệ giải quyết đúng hạn &amp; Tồn tại bàn giao</h3>
            <p>
              Đã giải quyết {data.tickets.length - open}/{data.tickets.length} ·
              tính đúng hạn trên phiếu có mốc đóng.
            </p>
            <p>
              Còn {open} ticket đang theo dõi trên tổng {data.tickets.length} hồ
              sơ · {snags} mục snag bàn giao.
            </p>
            <div className="exec-inline-meta">
              <span>
                Có mốc đóng <b>{closed.length} phiếu</b>
              </span>
              <span>
                Độ hài lòng CSAT:{" "}
                <b>
                  {rated.length
                    ? (
                        rated.reduce((s, t) => s + t.rating, 0) / rated.length
                      ).toFixed(1) + " / 5"
                    : "Chưa có"}
                </b>
              </span>
            </div>
          </div>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box">
            <CheckCircle2 size={18} />
          </span>
          <small>Hàng đợi cần phản hồi</small>
          <strong>{open}</strong>
          <Link href="/crm/support">
            Mở hàng đợi <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    );
  }

  if (role === "legal") {
    const checks = [
      ...data.projects.map((p) => {
        let note = "Chưa mở cọc";
        if (p.published && p.policy.eligible) {
          try {
            checkDeposit(
              p.file,
              p.id,
              Math.min(
                ...units
                  .filter((u) => u.projectId === p.id)
                  .map((u) => u.price),
              ),
              0,
              p.policy.amount,
              now,
            );
            note = "Đủ hồ sơ mẫu";
          } catch (e) {
            note = (e as Error).message;
          }
        }
        return [p.name, note, "Bản " + (p.file?.revision ?? "—")];
      }),
      [
        "Quyền dữ liệu cá nhân",
        String(
          data.privacyRequests?.filter((r) => r.status === "OPEN").length ?? 0,
        ) + " yêu cầu mở",
        "Mô phỏng",
      ],
      [
        "Hợp đồng & Diff",
        `${data.contracts.length} hồ sơ liên kết`,
        "Maker-Checker",
      ],
    ];
    return (
      <section
        className="exec-deck exec-split"
        aria-label="Ma trận tuân thủ pháp chế"
      >
        <div>
          <p className="eyebrow">PHÁP CHẾ &amp; TUÂN THỦ DOANH NGHIỆP</p>
          <h3>Ma trận kiểm soát văn bản, hợp đồng &amp; DSR</h3>
          <div className="exec-matrix">
            {checks.map(([title, note, badge]) => (
              <div key={title} className="exec-matrix-item">
                <FileCheck2 size={16} />
                <div style={{ flex: 1 }}>
                  <div className="exec-matrix-top">
                    <strong>{title}</strong>
                    <span className="exec-mini-tag">{badge}</span>
                  </div>
                  <small>{note}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box">
            <AlertTriangle size={18} />
          </span>
          <small>Chờ rà soát / ký</small>
          <strong>
            {data.contracts.filter((c) => c.status !== "Đã ký demo").length}
          </strong>
          <Link href="/crm/contracts#privacy">Xử lý yêu cầu dữ liệu</Link>
          <Link href="/crm/contracts">
            Mở hợp đồng <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    );
  }

  if (role === "finance") {
    const {
      gross: confSum,
      allocated: allocSum,
      pending: refSum,
      settled,
      available: availSum,
    } = fundTotals(data);
    const maxVal = Math.max(1, confSum, allocSum, refSum, availSum);
    return (
      <section
        className="exec-deck exec-split"
        aria-label="Sổ cái quỹ số dư chung Q-04"
      >
        <div>
          <p className="eyebrow">TÀI CHÍNH · QUỸ SỐ DƯ CHUNG Q-04</p>
          <h3>Thác đối soát dòng tiền cọc, phân bổ &amp; hoàn tiền</h3>
          <svg
            viewBox="0 0 460 128"
            className="exec-svg"
            role="img"
            aria-label="Thác dòng tiền Q-04"
          >
            {[
              ["Thu đã xác nhận", confSum, "#15803d"],
              ["Đã phân bổ kỳ", allocSum, "#111418"],
              ["Yêu cầu hoàn", refSum, "#c6a15b"],
              ["Khả dụng còn lại", availSum, "#7c5e24"],
            ].map(([lbl, val, clr], i) => {
              const num = Number(val);
              const w = Math.max(0, (num / maxVal) * 210);
              const y = 8 + i * 30;
              return (
                <g key={String(lbl)}>
                  <text x="0" y={y + 15} className="svg-label">
                    {String(lbl)}
                  </text>
                  <rect
                    x="132"
                    y={y}
                    width={w}
                    height="20"
                    rx="6"
                    fill={String(clr)}
                  />
                  <text x="352" y={y + 15} className="svg-val">
                    {compactMoney(num)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box">
            <Wallet size={18} />
          </span>
          <small>Đã hoàn {money(settled)}</small>
          <small>Chờ hoàn {money(refSum)}</small>
          <small>Khả dụng {money(availSum)}</small>
          <small>Chờ đối soát</small>
          <strong>
            {data.payments.filter((p) => p.status === "VERIFICATION").length}
          </strong>
          <small style={{ opacity: 0.7 }}>
            {(data.ledger ?? []).length} bút toán bất biến
          </small>
          <Link href="/crm/payments">
            Mở đối soát <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    );
  }

  if (role === "manager") {
    const t = Math.max(1, units.length);
    return (
      <section
        className="exec-deck exec-split"
        aria-label="Phân tích giỏ hàng toàn dự án"
      >
        <div>
          <p className="eyebrow">ĐIỀU HÀNH · TỒN KHO ĐA DỰ ÁN</p>
          <h3>Tỷ trọng giỏ hàng &amp; hiệu quả hấp thụ ({units.length} căn)</h3>
          <div
            className="exec-stack-bar"
            role="img"
            aria-label={`Còn trống ${available}, đang giữ ${held}, đã cọc ${reserved}, đã bán ${sold}`}
          >
            <i
              style={{
                width: `${(available / t) * 100}%`,
                background: "#15803d",
              }}
              title={`Còn trống: ${available}`}
            />
            <i
              style={{ width: `${(held / t) * 100}%`, background: "#c6a15b" }}
              title={`Đang giữ: ${held}`}
            />
            <i
              style={{
                width: (reserved * 100) / t + "%",
                background: "#725739",
              }}
              title={"Đã cọc " + reserved}
            />
            <i
              style={{ width: `${(sold / t) * 100}%`, background: "#111418" }}
              title={`Đã bán: ${sold}`}
            />
          </div>
          <div className="exec-legend">
            <span>
              <em style={{ background: "#15803d" }} />
              Còn trống: <b>{available}</b>
            </span>
            <span>
              <em style={{ background: "#c6a15b" }} />
              Đang giữ: <b>{held}</b>
            </span>
            <span>
              Đã cọc <b>{reserved}</b>
            </span>
            <span>
              <em style={{ background: "#111418" }} />
              Đã bán: <b>{sold}</b>
            </span>
          </div>
          <div className="exec-project-pills">
            {data.projects.map((p) => {
              const pCount = units.filter(
                (u) => u.projectId === p.id && u.availability === "AVAILABLE",
              ).length;
              return (
                <span key={p.id}>
                  <b>{p.name}:</b> {pCount} trống
                </span>
              );
            })}
          </div>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box">
            <Building2 size={18} />
          </span>
          <small>Dự án đang vận hành</small>
          <strong>{data.projects.length}</strong>
          <Link href="/management/approvals">
            Duyệt yêu cầu <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    );
  }

  if (role === "platform") {
    return (
      <section
        className="exec-deck exec-split"
        aria-label="Kiến trúc đa tổ chức"
      >
        <div>
          <p className="eyebrow">NỀN TẢNG ĐA TỔ CHỨC · PHASE 4 API READY</p>
          <h3>Trạng thái Workspace, Sandbox 02 &amp; Hexagonal Gateway</h3>
          <HealthPingBadge />
          <p>
            {!useDemo.getState().sample && isHttpApiEnabled()
              ? "HTTP xem trước · chưa đồng bộ lại dữ liệu"
              : "Lệnh mô phỏng trong trình duyệt"}
          </p>
          <div className="exec-matrix" style={{ marginTop: 12 }}>
            <div className="exec-matrix-item">
              <Server size={16} />
              <div>
                <strong>arvessa-premier</strong>
                <small>Primary Workspace · Active</small>
              </div>
            </div>
            <div className="exec-matrix-item">
              <Server size={16} />
              <div>
                <strong>arvessa-sandbox-02</strong>
                <small>
                  Sandbox ·{" "}
                  {data.labWorkspace?.paused ? "Tạm dừng" : "Hoạt động"}
                </small>
              </div>
            </div>
            <div className="exec-matrix-item">
              <ShieldCheck size={16} />
              <div>
                <strong>/api/v1/commands</strong>
                <small>Xem trước · Không lưu giao dịch</small>
              </div>
            </div>
            <div className="exec-matrix-item">
              <Building2 size={16} />
              <div>
                <strong>Trình xem không gian</strong>
                <small>WebGL High + 360° Sphere</small>
              </div>
            </div>
          </div>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box">
            <Server size={18} />
          </span>
          <small>Số tenant cô lập</small>
          <strong>2</strong>
          <Link href="/management/security">
            Kiểm tra bảo mật <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    );
  }

  // Admin: 9-role RBAC matrix & audit stream
  const recentAudit = data.audit.slice(-3).reverse();
  return (
    <section
      className="exec-deck exec-split"
      aria-label="Quản trị hệ thống 10 vai trò"
    >
      <div>
        <p className="eyebrow">
          QUẢN TRỊ HỆ THỐNG · RBAC {roles.length} VAI TRÒ &amp; AUDIT
        </p>
        <h3>Phạm vi quyền truy cập &amp; Live-Ops</h3>
        <div className="exec-role-pills">
          {roles.map((r) => (
            <span key={r} className={r === "admin" ? "is-gold" : ""}>
              {roleNames[r]}
            </span>
          ))}
        </div>
        <div className="exec-mini-list" style={{ marginTop: 14 }}>
          <strong>Nhật ký gần đây ({data.audit.length} bản ghi)</strong>
          {recentAudit.length ? (
            recentAudit.map((a, idx) => (
              <span key={`${a.at}-${idx}`}>
                <b>{a.actor}</b> · {a.action}
              </span>
            ))
          ) : (
            <span>Hệ thống sẵn sàng ghi nhận thao tác quản trị.</span>
          )}
        </div>
      </div>
      <div className="exec-side-kpi">
        <span className="exec-icon-box">
          <ShieldCheck size={18} />
        </span>
        <small>Nhân sự đang hoạt động</small>
        <strong>{data.employees.filter((e) => e.active).length}</strong>
        <Link href="/management/cms">
          Cấu hình CMS <ArrowUpRight size={14} />
        </Link>
      </div>
    </section>
  );
}
