"use client";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck, CheckCircle2, AlertTriangle, Building2, Wallet, Layers, Users, Server } from "lucide-react";
import { useDemo } from "@/services/store";
import { compactMoney } from "@/domain/format";
import { balance, confirmed } from "@/domain/payment-balance";
import { roleNames, roles, Scope } from "@/domain/types";

export function RoleExecutiveDeck({ scope }: { scope: Scope }) {
  const { data, session } = useDemo();
  const role = session?.role || "buyer";
  const units = data.properties;
  const available = units.filter((u) => u.availability === "AVAILABLE").length;
  const held = units.filter((u) => u.availability === "HELD").length;
  const sold = units.length - available - held;

  if (scope === "buyer" || role === "buyer") {
    const res = data.reservations.find((r) => r.buyerId === session?.id);
    const unit = units.find((u) => u.id === (res?.propertyId || "A0302")) || units[0];
    const progressPct =
      res?.status === "CONTRACT_COMPLETED"
        ? 100
        : res?.status === "CONTRACT_PENDING"
          ? 78
          : res?.status === "DEPOSIT_CONFIRMED"
            ? 62
            : res
              ? 35
              : 18;
    const r = 34;
    const circ = 2 * Math.PI * r;
    return (
      <section className="exec-deck exec-buyer" aria-label="Tổng quan căn hộ khách hàng">
        <div className="exec-buyer-photo">
          <img src="/images/signature/stillwater-360-living.webp" alt={`Phối cảnh ${unit?.id}`} />
          <span className="exec-chip-gold">{unit?.id || "A0302"} · Tầng {unit?.floor || 3}</span>
        </div>
        <div className="exec-buyer-body">
          <p className="eyebrow">HÀNH TRÌNH SỞ HỮU</p>
          <h3>{unit?.name || "Residence A0302"}</h3>
          <p>
            {unit?.area} m² · {unit?.beds} phòng ngủ · {unit?.direction} · {compactMoney(unit?.price || 0)}
          </p>
          <div className="exec-progress-row">
            <svg width="84" height="84" viewBox="0 0 84 84" className="exec-ring" aria-label={`Tiến độ ${progressPct}%`}>
              <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(17,20,24,.1)" strokeWidth="7" />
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
              <text x="42" y="47" textAnchor="middle" className="exec-ring-label">{progressPct}%</text>
            </svg>
            <div className="exec-buyer-actions">
              <strong>{res ? `Hồ sơ giữ chỗ: ${res.status}` : "Sẵn sàng đặt lịch tham quan riêng"}</strong>
              <div className="exec-link-row">
                <Link href="/showroom">Mở Showroom 3D <ArrowUpRight size={14} /></Link>
                <Link href={`/properties/${unit?.id || "A0302"}`}>Chi tiết căn <ArrowUpRight size={14} /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (role === "sales") {
    const stages = ["Mới", "Tư vấn", "Tham quan", "Đàm phán", "Thành công"];
    const counts = stages.map((st) => data.opportunities.filter((o) => o.stage === st).length);
    const maxC = Math.max(1, ...counts);
    return (
      <section className="exec-deck exec-split" aria-label="Phễu chuyển đổi kinh doanh">
        <div>
          <p className="eyebrow">PHỄU CHUYỂN ĐỔI · SALES PIPELINE</p>
          <h3>Hiệu suất cơ hội theo giai đoạn</h3>
          <svg viewBox="0 0 420 156" className="exec-svg" role="img" aria-label="Biểu đồ phễu cơ hội">
            {stages.map((st, idx) => {
              const y = 10 + idx * 28;
              const w = Math.max(64, (counts[idx] / maxC) * 280);
              const fill = idx === 4 ? "#15803d" : idx >= 2 ? "#c6a15b" : "#111418";
              return (
                <g key={st}>
                  <text x="0" y={y + 15} className="svg-label">{st}</text>
                  <rect x="92" y={y} width={w} height="20" rx="6" fill={fill} opacity={0.92} />
                  <text x={92 + w + 10} y={y + 15} className="svg-val">{counts[idx]}</text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box"><Users size={18} /></span>
          <small>Cơ hội đang mở</small>
          <strong>{data.opportunities.filter((o) => o.stage !== "Không thành công").length}</strong>
          <Link href="/crm/pipeline">Mở bảng Kanban <ArrowUpRight size={14} /></Link>
        </div>
      </section>
    );
  }

  if (role === "leader") {
    const team = data.employees.filter((e) => e.role === "sales");
    return (
      <section className="exec-deck exec-split" aria-label="Điều phối tải công việc đội ngũ">
        <div>
          <p className="eyebrow">ĐIỀU PHỐI ĐỘI NGŨ · SLA TRACKER</p>
          <h3>Phân bổ Lead &amp; Lịch hẹn theo nhân sự</h3>
          <div className="exec-bar-list">
            {team.map((emp) => {
              const lc = data.leads.filter((l) => l.assignee === emp.id).length;
              const pct = Math.min(100, Math.max(12, lc * 22));
              return (
                <div key={emp.id} className="exec-bar-row">
                  <span>{emp.name}</span>
                  <div className="exec-bar-track"><i style={{ width: `${pct}%` }} /></div>
                  <b>{lc} lead</b>
                </div>
              );
            })}
          </div>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box"><Layers size={18} /></span>
          <small>Tỷ lệ giữ SLA (demo)</small>
          <strong>96%</strong>
          <Link href="/crm/teams">Điều phối đội ngũ <ArrowUpRight size={14} /></Link>
        </div>
      </section>
    );
  }

  if (role === "support") {
    const open = data.tickets.filter((t) => t.status !== "Đã giải quyết").length;
    const total = Math.max(1, data.tickets.length);
    const resolvedPct = Math.round(((total - open) / total) * 100);
    const r = 36;
    const circ = 2 * Math.PI * r;
    return (
      <section className="exec-deck exec-split" aria-label="Hiệu suất SLA chăm sóc khách hàng">
        <div className="exec-gauge-wrap">
          <svg width="96" height="96" viewBox="0 0 96 96" aria-label={`Đã xử lý ${resolvedPct}%`}>
            <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(17,20,24,.1)" strokeWidth="8" />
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
            <text x="48" y="53" textAnchor="middle" className="exec-ring-label">{resolvedPct}%</text>
          </svg>
          <div>
            <p className="eyebrow">CHĂM SÓC KHÁCH HÀNG · SLA</p>
            <h3>Tỷ lệ giải quyết đúng hạn</h3>
            <p>Còn {open} ticket đang theo dõi trên tổng {data.tickets.length} hồ sơ.</p>
          </div>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box"><CheckCircle2 size={18} /></span>
          <small>Hàng đợi cần phản hồi</small>
          <strong>{open}</strong>
          <Link href="/crm/support">Mở hàng đợi <ArrowUpRight size={14} /></Link>
        </div>
      </section>
    );
  }

  if (role === "legal") {
    const checks = [
      ["Luật KDBĐS 29/2023", "Đạt kiểm tra mẫu"],
      ["Luật sửa đổi 48/2026", "Theo dõi hiệu lực 2027"],
      ["PDPL 91/2025", "Tối thiểu hóa dữ liệu"],
      ["Rà soát diff hợp đồng", `${data.contracts.length} hồ sơ liên kết`],
    ];
    return (
      <section className="exec-deck exec-split" aria-label="Ma trận tuân thủ pháp chế">
        <div>
          <p className="eyebrow">PHÁP CHẾ &amp; TUÂN THỦ</p>
          <h3>Ma trận kiểm soát văn bản &amp; hợp đồng</h3>
          <div className="exec-matrix">
            {checks.map(([title, note]) => (
              <div key={title} className="exec-matrix-item">
                <ShieldCheck size={16} />
                <div>
                  <strong>{title}</strong>
                  <small>{note}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box"><AlertTriangle size={18} /></span>
          <small>Chờ rà soát</small>
          <strong>{data.contracts.filter((c) => c.status !== "Đã ký demo").length}</strong>
          <Link href="/crm/contracts">Mở hợp đồng <ArrowUpRight size={14} /></Link>
        </div>
      </section>
    );
  }

  if (role === "finance") {
    const confSum = data.payments.filter(confirmed).reduce((s, p) => s + balance(p), 0);
    const refSum = data.payments
      .filter((p) => p.status === "REFUND_REQUESTED" || p.status === "REFUNDED")
      .reduce((s, p) => s + balance(p), 0);
    const maxVal = Math.max(1, confSum, refSum);
    return (
      <section className="exec-deck exec-split" aria-label="Sổ cái quỹ số dư chung Q-04">
        <div>
          <p className="eyebrow">TÀI CHÍNH · QUỸ SỐ DƯ CHUNG Q-04</p>
          <h3>Đối soát dòng tiền cọc &amp; hoàn tiền</h3>
          <svg viewBox="0 0 420 92" className="exec-svg" role="img" aria-label="So sánh tiền thu và hoàn">
            <text x="0" y="28" className="svg-label">Thu đã xác nhận</text>
            <rect x="128" y="14" width={Math.max(24, (confSum / maxVal) * 210)} height="22" rx="6" fill="#15803d" />
            <text x="348" y="29" className="svg-val">{compactMoney(confSum)}</text>
            <text x="0" y="68" className="svg-label">Yêu cầu hoàn</text>
            <rect x="128" y="54" width={Math.max(16, (refSum / maxVal) * 210)} height="22" rx="6" fill="#c6a15b" />
            <text x="348" y="69" className="svg-val">{compactMoney(refSum)}</text>
          </svg>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box"><Wallet size={18} /></span>
          <small>Chờ đối soát</small>
          <strong>{data.payments.filter((p) => p.status === "VERIFICATION").length}</strong>
          <Link href="/crm/payments">Mở đối soát <ArrowUpRight size={14} /></Link>
        </div>
      </section>
    );
  }

  if (role === "manager") {
    const t = Math.max(1, units.length);
    return (
      <section className="exec-deck exec-split" aria-label="Phân tích giỏ hàng toàn dự án">
        <div>
          <p className="eyebrow">ĐIỀU HÀNH · TỒN KHO ĐA DỰ ÁN</p>
          <h3>Tỷ trọng giỏ hàng theo trạng thái ({units.length} căn)</h3>
          <div className="exec-stack-bar" role="img" aria-label={`Còn trống ${available}, đang giữ ${held}, đã bán ${sold}`}>
            <i style={{ width: `${(available / t) * 100}%`, background: "#15803d" }} title={`Còn trống: ${available}`} />
            <i style={{ width: `${(held / t) * 100}%`, background: "#c6a15b" }} title={`Đang giữ: ${held}`} />
            <i style={{ width: `${(sold / t) * 100}%`, background: "#111418" }} title={`Đã cọc/bán: ${sold}`} />
          </div>
          <div className="exec-legend">
            <span><em style={{ background: "#15803d" }} />Còn trống: <b>{available}</b></span>
            <span><em style={{ background: "#c6a15b" }} />Đang giữ: <b>{held}</b></span>
            <span><em style={{ background: "#111418" }} />Đã cọc/bán: <b>{sold}</b></span>
          </div>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box"><Building2 size={18} /></span>
          <small>Dự án đang vận hành</small>
          <strong>{data.projects.length}</strong>
          <Link href="/management/approvals">Duyệt yêu cầu <ArrowUpRight size={14} /></Link>
        </div>
      </section>
    );
  }

  if (role === "platform") {
    return (
      <section className="exec-deck exec-split" aria-label="Kiến trúc đa tổ chức">
        <div>
          <p className="eyebrow">NỀN TẢNG ĐA TỔ CHỨC · TOPOLOGY</p>
          <h3>Trạng thái Workspace &amp; Sandbox 02</h3>
          <div className="exec-matrix">
            <div className="exec-matrix-item"><Server size={16} /><div><strong>arvessa-premier</strong><small>Primary Workspace · Active</small></div></div>
            <div className="exec-matrix-item"><Server size={16} /><div><strong>arvessa-sandbox-02</strong><small>UAT Isolation · Ready</small></div></div>
            <div className="exec-matrix-item"><ShieldCheck size={16} /><div><strong>Local Command Bus</strong><small>Zero PII Leak · Audited</small></div></div>
            <div className="exec-matrix-item"><Building2 size={16} /><div><strong>Spatial Engine</strong><small>WebGL + 360° Plates</small></div></div>
          </div>
        </div>
        <div className="exec-side-kpi">
          <span className="exec-icon-box"><Server size={18} /></span>
          <small>Số tenant cô lập</small>
          <strong>2</strong>
          <Link href="/management/security">Kiểm tra bảo mật <ArrowUpRight size={14} /></Link>
        </div>
      </section>
    );
  }

  // Admin: 9-role governance & live-ops
  return (
    <section className="exec-deck exec-split" aria-label="Quản trị hệ thống 9 vai trò">
      <div>
        <p className="eyebrow">QUẢN TRỊ HỆ THỐNG · RBAC 9 VAI TRÒ</p>
        <h3>Phạm vi quyền truy cập &amp; Live-Ops</h3>
        <div className="exec-role-pills">
          {roles.map((r) => (
            <span key={r} className={r === "admin" ? "is-gold" : ""}>{roleNames[r]}</span>
          ))}
        </div>
      </div>
      <div className="exec-side-kpi">
        <span className="exec-icon-box"><ShieldCheck size={18} /></span>
        <small>Nhân sự đang hoạt động</small>
        <strong>{data.employees.filter((e) => e.active).length}</strong>
        <Link href="/management/cms">Cấu hình CMS <ArrowUpRight size={14} /></Link>
      </div>
    </section>
  );
}
