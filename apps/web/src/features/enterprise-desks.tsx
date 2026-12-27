"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Filter,
  Kanban,
  Table2,
  CalendarDays,
  X,
  ShieldAlert,
  Building2,
  UserCheck,
  Wallet,
  Scale,
  Briefcase,
} from "lucide-react";
import { useDemo } from "@/services/store";
import { compactMoney, dateTime, money } from "@/domain/format";
import { buyerDues, buyerJourney, openOpportunity } from "@/domain/operations";
import { balance, confirmed } from "@/domain/payment-balance";
import { statusNames } from "@/domain/reservation";
import { roleCatalog, Role, Scope } from "@/domain/types";
import { Badge, Button, Modal } from "@/components/ui";
import { allocationActive, projectedCommission } from "@/domain/allocations";
import { useNow } from "@/lib/use-now";

import { deskScope, leadActivity, type PeriodKey } from "@/domain/desk-scope";
type SalesView = "table" | "kanban" | "calendar";

export function EnterpriseRoleDesk({ scope }: { scope: Scope }) {
  const { data, session, run, notify, journey, sample } = useDemo();
  const now = useNow();
  const role: Role = session?.role ?? "buyer";
  const meta = roleCatalog[role];

  const storageKey=["arvessa.desk",sample,scope,role,session?.id].join(".");
  const [view,setView]=useState(()=>{
    const defaults={period:"all" as PeriodKey,projectFilter:"",salesView:"table" as SalesView};
    try {
      const saved=JSON.parse(sessionStorage.getItem(storageKey) || "{}");
      if (["all","7d","30d","q4"].includes(saved.period)) defaults.period=saved.period;
      if (["table","kanban","calendar"].includes(saved.salesView)) defaults.salesView=saved.salesView;
      if (data.projects.some(p=>p.id===saved.projectFilter)) defaults.projectFilter=saved.projectFilter;
    } catch { /* Browser storage may be unavailable. */ }
    return defaults;
  });
  const {period,projectFilter,salesView}=view;
  function updateView(change:Partial<typeof view>){
    const next={...view,...change};
    setView(next);
    setDrawerLeadId("");
    setFeedback("");
    try { sessionStorage.setItem(storageKey,JSON.stringify(next)); } catch { /* Memory only */ }
  }
  const setSalesView=(salesView:SalesView)=>updateView({salesView});
  const [drawerLeadId, setDrawerLeadId] = useState<string>("");
  const [detail,setDetail]=useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [newPropUnit, setNewPropUnit] = useState("A0302");
  const [newPropPrice, setNewPropPrice] = useState("8500000000");
  const [newPropReason, setNewPropReason] = useState("Cập nhật bảng giá đợt 2 theo tiêu chuẩn bàn giao mới");
  const [agencyLeadName, setAgencyLeadName] = useState("");
  const [agencyLeadPhone, setAgencyLeadPhone] = useState("");
  const [agencyUnitId, setAgencyUnitId] = useState("B0201");

  const exec = async (cmd: Parameters<typeof run>[0]) => {
    if (busy) return;
    setBusy(true);
    setFeedback("");
    try {
      const res = await run(cmd);
      setFeedback(res.message);
      notify(res.message);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Thao tác không được phép.";
      setFeedback(msg);
      notify(msg);
    } finally {
      setBusy(false);
    }
  };

  const seller = role === "sales" ? session?.id : undefined;
  const desk = deskScope(data, projectFilter, period, now, seller);
  const { properties: scopedProps, opportunities: scopedOpps, variances: reconciliations } = desk;
  const signedValue = scopedOpps
    .filter((o) => o.stage === "Thành công" || o.stage === "Hợp đồng")
    .reduce((s, o) => s + o.amount, 0);
  const openPipelineValue = scopedOpps
    .filter(openOpportunity)
    .reduce((s, o) => s + o.amount, 0);
  const confirmedCash = desk.payments
    .filter(confirmed)
    .reduce((s, p) => s + balance(p), 0);

  const pendingVariances = reconciliations.filter(
    (r) => r.status !== "MATCHED",
  );
  const totalVarianceDelta = reconciliations
    .filter((r) => r.status !== "MATCHED")
    .reduce((s, r) => s + r.deltaAmount, 0);
  const priceProposals = ["manager","executive"].includes(role) ? desk.proposals : data.priceProposals ?? [];
  const agencyAllocations = data.agencyAllocations ?? [];
  const leadDuplicates = data.leadDuplicates ?? [];
  const accessRequests = data.accessRequests ?? [];

  const availableCount = scopedProps.filter((p) => p.availability === "AVAILABLE").length;
  const absorbedCount = scopedProps.filter(
    (p) => p.availability === "RESERVED" || p.availability === "SOLD",
  ).length;
  const absorptionPct = scopedProps.length
    ? Math.round((absorbedCount / scopedProps.length) * 100)
    : 0;
  const expiringHolds = desk.holds.filter(
    (r) =>
      ["TEMPORARILY_HELD", "EXTENSION_REQUESTED"].includes(r.status) &&
      r.expiresAt > now,
  );
  const pendingApprovals = desk.approvals;

  const periodLabel = {
    "7d": "7 ngày gần nhất",
    "30d": "30 ngày gần nhất",
    q4: "Quý 4/2026",
    all: "Toàn kỳ",
  }[period];

  const renderHeaderStrip = ({
    primaryAction,
    showFilters = true,
  }: {
    primaryAction?: { label: string; href: string };
    showFilters?: boolean;
  }) => (
    <header className="md-desk-head dashboard-welcome">
      <div>
        <div className="md-role-tag">
          <span className="eyebrow">{meta.code}</span>
          <b>{meta.name}</b>
          {session?.department && <em>· {session.department}</em>}
          {session?.name && <em>· {session.name}</em>}
        </div>
        <p className="md-role-mission">{meta.mission}</p>
      </div>
      <div className="md-desk-controls">
        {showFilters && ["leader","sales","finance","finance_controller","manager","executive"].includes(role) && (
          <>
            <select
              aria-label="Kỳ theo dõi"
              value={period}
              onChange={(e) => updateView({period:e.target.value as PeriodKey})}
            >
              <option value="7d">7 ngày</option>
              <option value="30d">30 ngày</option>
              <option value="q4">Quý 4/2026</option>
              <option value="all">Toàn kỳ</option>
            </select>
            <select
              aria-label="Phạm vi dự án"
              value={projectFilter}
              onChange={(e) => updateView({projectFilter:e.target.value})}
            >
              <option value="">Tất cả dự án</option>
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {(period!=="all"||projectFilter) && <button type="button" className="button secondary" onClick={()=>updateView({period:"all",projectFilter:""})}>Xóa bộ lọc</button>}
          </>
        )}
        {primaryAction && (
          <Link className="button md-primary-cta" href={primaryAction.href}>
            {primaryAction.label} <ArrowUpRight size={15} />
          </Link>
        )}
      </div>
    </header>
  );

  // R01 Ban điều hành & R02 Giám đốc kinh doanh — Midday Executive + Approvals
  if (role === "executive" || role === "manager") {
    const rows:Record<string,string[]>={
      "Cơ hội đến bước hợp đồng": scopedOpps.filter(o=>["Thành công","Hợp đồng"].includes(o.stage)).map(o=>[o.propertyId,o.name,o.expectedDate,money(o.amount)].join(" · ")),
      "Giỏ hàng hiện tại":scopedProps.map(p=>[p.id,statusNames[p.availability],money(p.price)].join(" · ")),
      "Cọc và chứng từ": [
        ...desk.payments.filter(confirmed).map(p=>[data.reservations.find(r=>r.id===p.reservationId)?.propertyId,"Cọc",dateTime(p.createdAt),money(balance(p))].join(" · ")),
        ...pendingVariances.map(v=>[v.propertyId,v.receiptRef,"Chênh lệch",money(-v.deltaAmount)].join(" · ")),
      ],
      "Lệnh giữ và ngoại lệ":[...expiringHolds.map(r=>r.propertyId+" · Hết hạn "+dateTime(r.expiresAt)),
        ...pendingApprovals.map(a=>a.reason),
        ...priceProposals.filter(p=>p.status==="LEGAL_CHECKED").map(p=>p.propertyId+" · "+p.reason)],
    };
    const targetVnd = projectFilter ? 35_000_000_000 : 80_000_000_000;
    const progressPct = Math.min(100, Math.round((signedValue / targetVnd) * 100));
    const actionablePrices = priceProposals.filter(
      (p) => p.status === "LEGAL_CHECKED",
    );
    return (
      <section className="md-desk" aria-label="Điều hành kinh doanh">
        {renderHeaderStrip({primaryAction:{label:"Trung tâm phê duyệt",href:"/management/approvals"}})}
        <small>Cơ hội theo ngày dự kiến · Cọc theo ngày thu · Đề nghị và đối soát theo hoạt động gần nhất</small>
        {detail && <Modal title={detail} onClose={()=>setDetail("")}>
          <p>{periodLabel} · {data.projects.find(p=>p.id===projectFilter)?.name ?? "Tất cả dự án"}</p>
          {!rows[detail]?.length && <p>Chưa có bản ghi phù hợp.</p>}
          {rows[detail]?.map((row,i)=><p className="record-sheet" key={i}>{row}</p>)}
        </Modal>}
        {feedback && <p className="md-feedback" role="status">{feedback}</p>}

        <div className="md-kpi-grid">
          <button type="button" className="md-kpi-card" onClick={()=>setDetail("Cơ hội đến bước hợp đồng")}>
            <small>CƠ HỘI ĐẾN BƯỚC HỢP ĐỒNG · {periodLabel.toUpperCase()}</small>
            <strong title={money(signedValue)}>{compactMoney(signedValue)}</strong>
            <p>
              Đạt <b>{progressPct}%</b> so với chỉ tiêu mẫu {compactMoney(targetVnd)} ({money(signedValue)}).
            </p>
            <span>Mở danh sách cơ hội →</span>
          </button>
          <button type="button" className="md-kpi-card" onClick={()=>setDetail("Giỏ hàng hiện tại")}>
            <small>GIỎ HIỆN TẠI · ĐÃ CỌC HOẶC BÁN</small>
            <strong>
              {absorbedCount} / {scopedProps.length} căn ({absorptionPct}%)
            </strong>
            <p>
              Còn trống <b>{availableCount}</b> căn · Tách riêng với lượt giữ chỗ tạm thời.
            </p>
            <span>Xem tình trạng từng căn →</span>
          </button>
          <button type="button" className="md-kpi-card" onClick={()=>setDetail("Cọc và chứng từ")}>
            <small>CỌC THỰC THU TRONG KỲ</small>
            <strong title={money(confirmedCash)}>{compactMoney(confirmedCash)}</strong>
            <p>
              Dự báo mở {compactMoney(openPipelineValue)} · Lệch chưa khớp{" "}
              <b className="md-delta-neg">{money(-totalVarianceDelta)}</b>.
            </p>
            <span>Truy ngược khoản lệch →</span>
          </button>
          <button type="button" className="md-kpi-card" onClick={()=>setDetail("Lệnh giữ và ngoại lệ")}>
            <small>GIỮ CHỖ SẮP HẾT &amp; ĐỀ NGHỊ NGOẠI LỆ</small>
            <strong>
              {expiringHolds.length} giữ · {actionablePrices.length + pendingApprovals.length} duyệt
            </strong>
            <p>
              Hạn mức duyệt giá {role === "executive" ? "Toàn quyền TGĐ" : "500 triệu ₫ · Vượt mức chuyển Ban điều hành"}.
            </p>
            <span>Xem lệnh giữ &amp; hạn mức →</span>
          </button>
        </div>

        <div className="md-exec-split">
          <div className="md-card">
            <div className="md-card-head">
              <h2>Hiệu quả theo dự án ({periodLabel})</h2>
              <small>Đơn vị: VND nguyên · nhấp để lọc danh sách</small>
            </div>
            <div className="table-scroll">
              <table className="tw-table">
                <thead>
                  <tr>
                    <th>Dự án</th>
                    <th className="num">Tổng căn</th>
                    <th className="num">Còn trống</th>
                    <th className="num">Cơ hội mở</th>
                    <th className="num">Lệch thực thu</th>
                    <th>Phụ trách</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {data.projects.filter(p=>!projectFilter || projectFilter===p.id).map((proj) => {
                    const pUnits = data.properties.filter((u) => u.projectId === proj.id);
                    const pAvail = pUnits.filter((u) => u.availability === "AVAILABLE").length;
                    const pOpen = scopedOpps
                      .filter(
                        (o) =>
                          openOpportunity(o) &&
                          pUnits.some((u) => u.id === o.propertyId),
                      )
                      .reduce((s, o) => s + o.amount, 0);
                    const pVar = reconciliations
                      .filter(
                        (r) =>
                          r.status !== "MATCHED" &&
                          pUnits.some((u) => u.id === r.propertyId),
                      )
                      .reduce((s, r) => s + r.deltaAmount, 0);
                    return (
                      <tr key={proj.id}>
                        <td>
                          <strong>{proj.name}</strong>
                          <small>{proj.location}</small>
                        </td>
                        <td className="num">{pUnits.length}</td>
                        <td className="num">{pAvail}</td>
                        <td className="num" title={money(pOpen)}>
                          {compactMoney(pOpen)}
                        </td>
                        <td className="num">
                          {pVar !== 0 ? (
                            <span className="md-delta-neg">{pVar<0?"Thu dư ":""}{money(-pVar)}</span>
                          ) : (
                            "0 ₫"
                          )}
                        </td>
                        <td>{proj.id === "stillwater" ? "Minh Vũ" : proj.id === "cedar" ? "Quang Phạm" : "Đức Anh"}</td>
                        <td>
                          <Link href={`/crm/reports?project=${proj.id}`}>
                            Đối chiếu ↗
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md-card">
            <div className="md-card-head">
              <h2>Quyết định cần duyệt ({actionablePrices.length})</h2>
              <small>Kiểm tra hạn mức &amp; danh tính</small>
            </div>
            {actionablePrices.length === 0 ? (
              <p className="md-empty">Không có đề xuất giá chờ duyệt ở bước này.</p>
            ) : (
              <div className="md-decision-list">
                {actionablePrices.map((prop) => {
                  const delta = prop.proposedPrice - prop.currentPrice;
                  const exceedsR02 = Math.abs(delta) > 500_000_000;
                  return (
                    <article key={prop.id} className="md-decision-item">
                      <div className="md-decision-top">
                        <strong>
                          {prop.propertyId} · Bảng giá v{prop.version}
                        </strong>
                        <Badge>{exceedsR02 ? "Vượt hạn mức R02" : "Trong hạn mức"}</Badge>
                      </div>
                      <p>{prop.reason}</p>
                      <small>
                        Hiện tại {money(prop.currentPrice)} → Đề xuất{" "}
                        <b>{money(prop.proposedPrice)}</b> ({delta >= 0 ? "+" : ""}
                        {money(delta)}) · Hiệu lực đến {prop.effectiveUntil}
                      </small>
                      <div className="md-decision-actions">
                        <Button
                          disabled={busy || (role==="manager" && exceedsR02)}
                          onClick={() =>
                            void exec({
                              type: "price-proposal",
                              action: "approve",
                              id: prop.id,
                              reason:
                                role === "executive"
                                  ? "TGĐ phê duyệt vượt hạn mức"
                                  : "GĐKD phê duyệt trong hạn mức",
                            })
                          }
                        >
                          {role==="manager" && exceedsR02 ? "Chờ Ban điều hành duyệt" : "Phê duyệt giá"}
                        </Button>
                        <Button
                          className="secondary"
                          disabled={busy}
                          onClick={() =>
                            void exec({
                              type: "price-proposal",
                              action: "reject",
                              id: prop.id,
                              reason: "Cần bổ sung phân tích biên lợi nhuận",
                            })
                          }
                        >
                          Trả lại
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  // R11 Kế toán công nợ & R12 Kiểm soát tài chính — Midday Financial Reconciliation (500M vs 480M = 20M)
  if (role === "finance" || role === "finance_controller") {
    const dueTotal = reconciliations.reduce((s, r) => s + r.dueAmount, 0);
    const receivedTotal = reconciliations.reduce((s, r) => s + r.receivedAmount, 0);
    const refundWaiting = desk.payments.filter(
      (p) => p.status === "REFUND_REQUESTED" || p.status === "REFUND_APPROVED",
    );
    return (
      <section className="md-desk" aria-label="Bàn đối soát tài chính & kiểm soát">
        {renderHeaderStrip({
          primaryAction: {
            label: role === "finance_controller" ? "Mở phê duyệt độc lập" : "Mở sổ đặt cọc & công nợ",
            href: role === "finance_controller" ? "/management/approvals" : "/crm/payments",
          },
        })}
        {feedback && <p className="md-feedback" role="status">{feedback}</p>}

        <div className="md-kpi-grid md-kpi-5">
          <div className="md-kpi-card">
            <small>GIÁ TRỊ ĐỐI CHIẾU</small>
            <strong title={money(dueTotal)}>{money(dueTotal)}</strong>
            <p>Theo chứng từ, chưa phân bổ vào hợp đồng</p>
          </div>
          <div className="md-kpi-card">
            <small>BÁO CÓ TRÊN CHỨNG TỪ</small>
            <strong title={money(receivedTotal)}>
              {money(receivedTotal)}
            </strong>
            <p>Cọc đã xác nhận riêng: {money(confirmedCash)}</p>
          </div>
          <a className="md-kpi-card is-alert" href="#variance-desk">
            <small>PHIẾU CHƯA KHỚP</small>
            <strong>
              {pendingVariances.length} khoản · {money(-totalVarianceDelta)}
            </strong>
            <p>Chênh lệch ròng của các phiếu đang mở</p>
            <span>Mở đúng khoản chênh lệch ↓</span>
          </a>
          <Link className="md-kpi-card" href="/crm/payments">
            <small>QUÁ HẠN / CHỜ XÁC MINH CỌC</small>
            <strong>
              {desk.payments.filter((p) => p.status === "VERIFICATION").length} giao dịch
            </strong>
            <p>Chứng từ đặt cọc cần đối chiếu</p>
            <span>Xem chứng từ cọc →</span>
          </Link>
          <Link className="md-kpi-card" href="/management/approvals">
            <small>HÀNG ĐỢI HOÀN TIỀN</small>
            <strong>{refundWaiting.length} hồ sơ</strong>
            <p>Tách biệt danh tính lập (R11) &amp; duyệt (R12)</p>
            <span>Mở trung tâm duyệt →</span>
          </Link>
        </div>

        <div id="variance-desk" className="md-card">
          <div className="md-card-head">
            <h2>
              <Wallet size={17} /> Đối chiếu chứng từ · {periodLabel}
            </h2>
            <small>
              {role === "finance"
                ? "R11 Kế toán đối chiếu — không tự duyệt hoàn"
                : "Kiểm soát độc lập sau khi kế toán đối chiếu"}
            </small>
          </div>
          <div className="table-scroll">
            <table className="tw-table">
              <thead>
                <tr>
                  <th>Chứng từ / Kỳ</th>
                  <th>Mã căn &amp; Khách</th>
                  <th className="num">Đối chiếu</th>
                  <th className="num">Chứng từ đến</th>
                  <th className="num">Chênh lệch</th>
                  <th>Trạng thái</th>
                  <th>Thao tác nghiệp vụ</th>
                </tr>
              </thead>
              <tbody>
                {!reconciliations.length && <tr><td colSpan={7}>Không có chứng từ trong phạm vi đã chọn.</td></tr>}
                {reconciliations.map((v) => {
                  const buyerName =
                    data.customers.find((c) => c.id === v.buyerId)?.name ?? v.buyerId;
                  return (
                    <tr key={v.id}>
                      <td>
                        <strong>{v.receiptRef}</strong>
                        <small>{v.period}</small>
                      </td>
                      <td>
                        <strong>{v.propertyId}</strong>
                        <small>{buyerName}</small>
                      </td>
                      <td className="num">{money(v.dueAmount)}</td>
                      <td className="num">{money(v.receivedAmount)}</td>
                      <td className="num">
                        {v.deltaAmount > 0 ? (
                          <strong className="md-delta-neg">-{money(v.deltaAmount)}</strong>
                        ) : v.deltaAmount < 0 ? (
                          <strong className="md-delta-neg">Thu dư {money(-v.deltaAmount)}</strong>
                        ) : (
                          <strong className="md-delta-pos">0 ₫ (Khớp đủ)</strong>
                        )}
                      </td>
                      <td>
                        <Badge>
                          {v.status === "PENDING_RECONCILIATION"
                            ? "Chờ đối soát"
                            : v.status === "PARTIAL_CONFIRMED"
                              ? "Đã xác nhận một phần"
                              : v.status === "MATCHED"
                                ? "Đã khớp đủ"
                                : "Đang giữ đối soát"}
                        </Badge>
                        {v.approvedBy && v.handledBy && v.status!=="PENDING_RECONCILIATION" && <small>Đã kiểm soát độc lập</small>}
                        <details><summary>Lịch sử · {v.history.length}</summary>{v.history.map((entry,i)=><p key={i}>{dateTime(entry.at)} · {entry.actor} · {entry.text}</p>)}</details>
                      </td>
                      <td>
                        <div className="md-inline-actions">
                          {role === "finance" && v.status === "PENDING_RECONCILIATION" && (
                            <>
                              <Button
                                disabled={busy || !v.allowPartial || v.deltaAmount<=0 || v.receivedAmount<=0}
                                onClick={() =>
                                  void exec({
                                    type: "reconcile-variance", revision: v.history.length,
                                    action: "confirm-partial",
                                    id: v.id,
                                    key: `partial-${v.id}`,
                                  })
                                }
                              >
                                Xác nhận 1 phần · {money(v.receivedAmount)}
                              </Button>
                              <Button
                                className="secondary"
                                disabled={busy}
                                onClick={() =>
                                  void exec({
                                    type: "reconcile-variance", revision: v.history.length,
                                    action: "hold-variance",
                                    id: v.id,
                                    note: `Chờ bổ sung chứng từ · chênh lệch ${money(v.deltaAmount)}`,
                                  })
                                }
                              >
                                Giữ chờ bổ sung
                              </Button>
                            </>
                          )}
                          {role === "finance" && v.deltaAmount > 0 && ["PARTIAL_CONFIRMED","DISPUTED"].includes(v.status) && (
                            <Button
                              disabled={busy}
                              onClick={() =>
                                void exec({
                                  type: "reconcile-variance", revision: v.history.length,
                                  action: "match-full",
                                  id: v.id,
                                })
                              }
                            >
                              Bổ sung {money(v.deltaAmount)}
                            </Button>
                          )}
                          {role==="finance_controller" && !v.handledBy && <small>Chờ kế toán đối chiếu</small>}
                          {role === "finance_controller" && !!v.handledBy && ["PARTIAL_CONFIRMED","MATCHED"].includes(v.status) && !v.approvedBy && (
                            <Button
                              disabled={busy}
                              onClick={() =>
                                void exec({
                                  type: "reconcile-variance", revision: v.history.length,
                                  action: "approve-controller",
                                  id: v.id,
                                  note: "Kiểm soát tài chính xác nhận đối chiếu độc lập",
                                })
                              }
                            >
                              Kiểm soát xác nhận độc lập
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {reconciliations[0] && (
            <p className="md-footnote">
              <strong>Ghi chú kiểm toán:</strong> {reconciliations[0].note}
            </p>
          )}
        </div>
      </section>
    );
  }

  // R04 Sales & R03 Leader — Twenty CRM Saved Views (Table / Kanban / Calendar) + Side Record Drawer
  if (role === "sales" || role === "leader") {
    const visibleLeads = desk.leads;
    const activeLead = visibleLeads.find(l=>l.id===drawerLeadId);
    const activeUnit = data.properties.find(p=>p.id===activeLead?.propertyId);
    const {visits:activeVisits, quotes:activeQuotes} = activeLead
      ? leadActivity(data, activeLead, seller) : {visits:[],quotes:[]};
    return (
      <section className="md-desk" aria-label="Hồ sơ kinh doanh">
        {renderHeaderStrip({
          primaryAction: { label: "Thêm khách", href: "/crm/leads?create=1" },
        })}
        {feedback && <p className="md-feedback" role="status">{feedback}</p>}

        <small>Hồ sơ theo hoạt động gần nhất · Cơ hội theo ngày dự kiến · Lịch theo ngày hẹn (UTC+7)</small>
        <div className="tw-view-bar">
          <div
            className="tw-view-tabs"
            role="tablist"
            aria-label="Chế độ xem hồ sơ cùng nguồn dữ liệu"
            onKeyDown={(event) => {
              const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
              const index = tabs.findIndex(tab => tab === event.target);
              if (index < 0) return;
              const next = {
                ArrowRight: (index + 1) % tabs.length,
                ArrowLeft: (index + tabs.length - 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1,
              }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              tabs[next].focus();
              tabs[next].click();
            }}
          >
            <button
              type="button"
              role="tab"
              tabIndex={salesView === "table" ? 0 : -1}
              aria-selected={salesView === "table"}
              onClick={() => setSalesView("table")}
            >
              <Table2 size={14} /> Bảng hồ sơ ({visibleLeads.length})
            </button>
            <button
              type="button"
              role="tab"
              tabIndex={salesView === "kanban" ? 0 : -1}
              aria-selected={salesView === "kanban"}
              onClick={() => setSalesView("kanban")}
            >
              <Kanban size={14} /> Kanban cơ hội ({scopedOpps.length})
            </button>
            <button
              type="button"
              role="tab"
              tabIndex={salesView === "calendar" ? 0 : -1}
              aria-selected={salesView === "calendar"}
              onClick={() => setSalesView("calendar")}
            >
              <CalendarDays size={14} /> Lịch hẹn ({desk.visits.length})
            </button>
          </div>
          <div className="tw-view-meta">
            <span>
              <Filter size={13} /> {periodLabel} · {data.projects.find(p=>p.id===projectFilter)?.name ?? "Tất cả dự án"}
            </span>
          </div>
        </div>

        <div className={`tw-workspace-split ${activeLead ? "has-drawer" : ""}`}>
          <div className="md-card tw-main-pane">
            {salesView === "table" && (
              <div className="table-scroll">
                <table className="tw-table">
                  <thead>
                    <tr>
                      <th>Khách hàng</th>
                      <th>Mã căn</th>
                      <th>Nguồn</th>
                      <th>Trạng thái</th>
                      <th className="num">Ngân sách</th>
                      <th>Phụ trách</th>
                      <th>Bước tiếp theo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleLeads.map((l) => {
                      const empName =
                        data.employees.find((e) => e.id === l.assignee)?.name ??
                        l.assignee;
                      return (
                        <tr
                          key={l.id}
                          className={drawerLeadId === l.id ? "is-selected" : ""}
                          onClick={() => setDrawerLeadId(l.id)}
                          style={{ cursor: "pointer" }}
                        >
                          <td>
                            <strong>{l.name}</strong>
                            <small>{l.phone}</small>
                          </td>
                          <td>
                            <code>{l.propertyId}</code>
                          </td>
                          <td>{l.source}</td>
                          <td>
                            <Badge>{l.status}</Badge>
                          </td>
                          <td className="num">{compactMoney(l.budget)}</td>
                          <td>{empName}</td>
                          <td>
                            <button
                              type="button"
                              className="tw-inline-open"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDrawerLeadId(l.id);
                              }}
                            >
                              Mở hồ sơ →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {salesView === "kanban" && (
              <div className="tw-kanban-row">
                {Array.from(new Set(["Tư vấn", "Tham quan", "Đặt cọc", "Hợp đồng", "Thành công", ...scopedOpps.map(o=>o.stage)])).map(
                  (stage) => {
                    const cards = scopedOpps.filter((o) => o.stage === stage);
                    return (
                      <div key={stage} className="tw-kanban-col">
                        <header>
                          <strong>{stage}</strong>
                          <span>{cards.length}</span>
                        </header>
                        {cards.map((c) => (
                          <article key={c.id} className="tw-kanban-card">
                            <small>{c.propertyId}</small>
                            <strong>{c.name}</strong>
                            <b>{compactMoney(c.amount)}</b>
                            <p>{c.nextAction}</p>
                            <Link href={`/properties/${c.propertyId}`}>
                              Mở căn ↗
                            </Link>
                          </article>
                        ))}
                        {!cards.length && (
                          <p className="md-empty">Chưa có cơ hội ở bước này.</p>
                        )}
                      </div>
                    );
                  },
                )}
              </div>
            )}

            {salesView === "calendar" && (
              <div className="tw-timeline-list">
                {desk.visits.map((a) => {
                  const cust =
                    data.customers.find((c) => c.id === a.customerId)?.name ??
                    a.customerId;
                  return (
                    <div key={a.id} className="tw-timeline-row">
                      <time>{dateTime(a.date)}</time>
                      <div>
                        <strong>
                          {a.propertyId} · {cust}
                        </strong>
                        <small>{a.status}</small>
                      </div>
                      <Link href={`/crm/appointments?visit=${encodeURIComponent(a.id)}`}>
                        Xử lý lịch ↗
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {activeLead && (
            <aside className="md-card tw-side-drawer" aria-label={`Hồ sơ chi tiết ${activeLead.name}`}>
              <div className="tw-drawer-head">
                <div>
                  <small>HỒ SƠ KHÁCH HÀNG · {activeLead.id}</small>
                  <h3>{activeLead.name}</h3>
                </div>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Đóng bảng chi tiết"
                  onClick={() => setDrawerLeadId("")}
                >
                  <X size={16} />
                </button>
              </div>
              <dl className="tw-drawer-meta">
                <div>
                  <dt>Căn quan tâm</dt>
                  <dd>
                    <strong>{activeLead.propertyId}</strong>
                    {activeUnit && ` · ${compactMoney(activeUnit.price)}`}
                  </dd>
                </div>
                <div>
                  <dt>Nguồn &amp; Liên hệ</dt>
                  <dd>
                    {activeLead.source} · {activeLead.phone}
                  </dd>
                </div>
                <div>
                  <dt>Lịch hẹn liên kết</dt>
                  <dd>{activeVisits.length} lịch</dd>
                </div>
                <div>
                  <dt>Báo giá theo lịch</dt>
                  <dd>{activeQuotes.length} bản</dd>
                </div>
              </dl>
              {activeVisits.map(a=><details key={a.id}>
                <summary>{dateTime(a.date)} · {a.status}</summary>
                <Link href={"/crm/appointments?visit="+encodeURIComponent(a.id)}>Mở lịch {a.propertyId} ↗</Link>
                {activeQuotes.filter(q=>q.visit===a.id).map(q=><p key={q.id}>Báo giá v{q.version} · {money(q.price)} · Hạn {dateTime(q.expires)}</p>)}
              </details>)}
              <p className="tw-drawer-note">{activeLead.notes}</p>
              <div className="tw-drawer-actions">
                <Link
                  className="button"
                  href={`/appointments?property=${activeLead.propertyId}`}
                >
                  Đặt lịch xem {activeLead.propertyId} ↗
                </Link>
                <Link
                  className="button secondary"
                  href={`/properties/${activeLead.propertyId}`}
                >
                  Mở hồ sơ căn
                </Link>
                <Link className="button secondary" href="/crm/leads">
                  Mở toàn trang Leads
                </Link>
              </div>
            </aside>
          )}
        </div>
      </section>
    );
  }

  // R07 Product & Pricing + R08 Sales Admin (E01 Price Versioning → Legal → Approve → Publish)
  if (role === "product_pricing" || role === "sales_admin") {
    return (
      <section className="md-desk" aria-label="Bàn sản phẩm, phiên bản giá và mở giỏ">
        {renderHeaderStrip({
          primaryAction: {
            label: role === "sales_admin" ? "Mở trung tâm giữ căn" : "Mở danh mục giỏ hàng",
            href: role === "sales_admin" ? "/crm/reservations" : "/crm/inventory",
          },
        })}
        {feedback && <p className="md-feedback" role="status">{feedback}</p>}

        {role === "product_pricing" && (
          <div className="md-card">
            <div className="md-card-head">
              <h2>Trình đề xuất phiên bản giá mới (Không tự duyệt)</h2>
              <small>Luồng E01: R07 lập → R10 Pháp chế kiểm tra → R02/R01 duyệt → R08 mở giỏ</small>
            </div>
            <div className="md-inline-form">
              <select
                aria-label="Chọn mã căn lập giá"
                value={newPropUnit}
                onChange={(e) => setNewPropUnit(e.target.value)}
              >
                {data.properties
                  .filter((p) => p.availability === "AVAILABLE")
                  .slice(0, 12)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} · Hiện tại {compactMoney(p.price)}
                    </option>
                  ))}
              </select>
              <input
                aria-label="Giá đề xuất VND"
                type="number"
                value={newPropPrice}
                onChange={(e) => setNewPropPrice(e.target.value)}
              />
              <input
                aria-label="Lý do điều chỉnh giá"
                value={newPropReason}
                onChange={(e) => setNewPropReason(e.target.value)}
              />
              <Button
                disabled={busy}
                onClick={() =>
                  void exec({
                    type: "price-proposal",
                    action: "create",
                    propertyId: newPropUnit,
                    proposedPrice: Number(newPropPrice),
                    reason: newPropReason,
                  })
                }
              >
                Lập phiên bản giá mới
              </Button>
            </div>
          </div>
        )}

        <div className="md-card">
          <div className="md-card-head">
            <h2>Danh sách phiên bản bảng giá ({priceProposals.length})</h2>
            <small>
              {role === "sales_admin"
                ? "Sales Admin chỉ được công bố bản ở trạng thái ĐÃ PHÊ DUYỆT"
                : "Theo dõi tiến độ rà soát và phê duyệt"}
            </small>
          </div>
          <div className="table-scroll">
            <table className="tw-table">
              <thead>
                <tr>
                  <th>Mã căn &amp; Phiên bản</th>
                  <th className="num">Giá hiện tại</th>
                  <th className="num">Giá đề xuất</th>
                  <th>Hiệu lực</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {priceProposals.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>
                        {p.propertyId} · v{p.version}
                      </strong>
                      <small>{p.reason}</small>
                    </td>
                    <td className="num">{money(p.currentPrice)}</td>
                    <td className="num">{money(p.proposedPrice)}</td>
                    <td>
                      {p.effectiveFrom} → {p.effectiveUntil}
                    </td>
                    <td>
                      <Badge>{p.status}</Badge>
                    </td>
                    <td>
                      {role === "sales_admin" && (
                        <Button
                          disabled={busy || p.status === "PUBLISHED"}
                          onClick={() =>
                            void exec({
                              type: "price-proposal",
                              action: "publish",
                              id: p.id,
                            })
                          }
                        >
                          {p.status === "PUBLISHED" ? "Đã áp dụng" : "Mở giỏ & áp dụng giá"}
                        </Button>
                      )}
                      {role === "product_pricing" && (
                        <small>{p.legalNote || "Chờ Pháp chế / Duyệt"}</small>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    );
  }

  // R06 CRM Coordinator & R05 Marketing (E02 Dedup / Attribution / Opt-out)
  if (role === "crm_coordinator" || role === "marketing") {
    const validOptIn = data.leads.filter((l) => l.consentMarketing !== false);
    const optedOut = data.leads.filter((l) => l.consentMarketing === false);
    return (
      <section className="md-desk" aria-label="Bàn điều phối CRM và Marketing">
        {renderHeaderStrip({
          primaryAction: {
            label: role === "marketing" ? "Mở chiến dịch nội dung" : "Mở toàn bộ khách tiềm năng",
            href: role === "marketing" ? "/crm/marketing" : "/crm/leads",
          },
        })}
        {feedback && <p className="md-feedback" role="status">{feedback}</p>}

        <div className="md-kpi-grid">
          <div className="md-kpi-card">
            <small>KHÁCH ĐỒNG Ý TIẾP THỊ (HỢP LỆ)</small>
            <strong>{validOptIn.length} hồ sơ</strong>
            <p>Đã loại tự động {optedOut.length} khách rút đồng ý (không gửi tin tiếp thị)</p>
          </div>
          <div className="md-kpi-card">
            <small>HỒ SƠ TRÙNG NGUỒN ĐANG MỞ</small>
            <strong>{leadDuplicates.filter((d) => d.status === "OPEN").length} ca</strong>
            <p>Phát hiện trùng giữa kênh Trực tiếp và Đại lý</p>
          </div>
          <div className="md-kpi-card">
            <small>LỊCH THAM QUAN ĐÃ XÁC NHẬN</small>
            <strong>{data.appointments.length} lịch</strong>
            <p>Gắn nguồn tiếp nhận rõ ràng theo từng mã căn</p>
          </div>
          <div className="md-kpi-card">
            <small>CHIẾN DỊCH MẪU</small>
            <strong>{data.campaigns.length} chiến dịch</strong>
            <p>Ngân sách mô phỏng, không gửi email/SMS thật</p>
          </div>
        </div>

        <div className="md-card">
          <div className="md-card-head">
            <h2>Xử lý trùng nguồn khách hàng (E02 · Bảo toàn lịch sử)</h2>
            <small>Gộp có xác nhận và bàn giao đúng chuyên viên phụ trách</small>
          </div>
          {leadDuplicates.map((d) => (
            <article key={d.id} className="md-decision-item">
              <div className="md-decision-top">
                <strong>
                  {d.customerName} · {d.phone}
                </strong>
                <Badge>{d.status}</Badge>
              </div>
              <p>{d.conflictReason}</p>
              <small>Các nguồn ghi nhận: {d.sources.join(" ↔ ")}</small>
              {d.status === "OPEN" && role === "crm_coordinator" && (
                <div className="md-decision-actions">
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void exec({
                        type: "lead-duplicate",
                        action: "merge",
                        id: d.id,
                        assignee: "staff-sales",
                        note: "Gộp hồ sơ, giữ nguồn đăng ký đầu tiên và phân công Linh Trần chăm sóc.",
                      })
                    }
                  >
                    Gộp hồ sơ &amp; giao Sales
                  </Button>
                  <Button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      void exec({
                        type: "lead-duplicate",
                        action: "reject",
                        id: d.id,
                        note: "Chuyển Trưởng nhóm phân xử tranh chấp đại lý.",
                      })
                    }
                  >
                    Chuyển tranh chấp
                  </Button>
                </div>
              )}
              {d.resolutionNote && <small>Kết quả: {d.resolutionNote}</small>}
            </article>
          ))}
        </div>
      </section>
    );
  }

  // R09 Channel Manager & R17 External Agency Partner (E08 Strict Isolation)
  if (role === "channel_manager" || role === "agency") {
    const myAgencyId = session?.agencyId;
    const activeAllocs = agencyAllocations.filter(a=>allocationActive(a,now) &&
      (role!=="agency" || a.agencyId===myAgencyId));
    const visibleAllocs = role==="agency" ? activeAllocs : agencyAllocations;
    const visibleUnits = data.properties.filter(p=>activeAllocs.some(a=>
      a.projectId===p.projectId && a.propertyIds.includes(p.id)));
    const selectedUnit=visibleUnits.find(p=>p.id===agencyUnitId)?.id ?? visibleUnits[0]?.id ?? "";
    const expires = activeAllocs.map(a=>a.validUntil).sort()[0];
    const validContact=agencyLeadName.trim().length>=2 && /^(?:0|\+84)[35789]\d{8}$/.test(agencyLeadPhone.trim().replace(/[ .-]/g,""));
    const myLeads =
      role === "agency"
        ? data.leads.filter((l) => l.agencyId === myAgencyId)
        : data.leads.filter((l) => Boolean(l.agencyId));

    return (
      <section className="md-desk" aria-label="Bàn quản trị kênh đại lý & cổng đối tác">
        {renderHeaderStrip({ showFilters: role === "channel_manager" })}
        {feedback && <p className="md-feedback" role="status">{feedback}</p>}

        <div className="md-kpi-grid">
          <div className="md-kpi-card">
            <small>GIỎ ỦY QUYỀN ĐANG HIỆU LỰC</small>
            <strong>{visibleUnits.length} căn</strong>
            <p>
              {role === "agency"
                ? `Phân phối bởi ${session?.name}`
                : `${activeAllocs.length} hợp đồng phân giỏ đang mở`}
            </p>
          </div>
          <div className="md-kpi-card">
            <small>KHÁCH ĐÃ ĐĂNG KÝ QUA KÊNH</small>
            <strong>{myLeads.length} hồ sơ</strong>
            <p>Không hiển thị dữ liệu của đại lý khác</p>
          </div>
          <div className="md-kpi-card">
            <small>HOA HỒNG KÊNH DỰ KIẾN (DEMO)</small>
            <strong>
              {compactMoney(
                projectedCommission(activeAllocs,visibleUnits),
              )}
            </strong>
            <p>Theo đơn giá và tỷ lệ trong từng hợp đồng còn hiệu lực. Chưa ghi nhận chi trả.</p>
          </div>
          <div className="md-kpi-card">
            <small>HIỆU LỰC ỦY QUYỀN</small>
            <strong>
              {expires ? expires.split("-").reverse().join("/") : "Không còn giỏ hiệu lực"}
            </strong>
            <p>Ngày hết hạn gần nhất · Giờ Việt Nam</p>
          </div>
        </div>

        <div className="md-card">
          <div className="md-card-head">
            <h2>
              <Building2 size={17} />{" "}
              {role === "agency"
                ? "Giỏ căn hộ được ủy quyền & Đăng ký khách hàng"
                : "Phân giỏ đại lý & Kiểm soát thu hồi (E08)"}
            </h2>
          </div>

          {role === "agency" && (
            <div className="md-inline-form" style={{ marginBottom: 16 }}>
              <select
                aria-label="Chọn căn thuộc giỏ đại lý"
                value={selectedUnit} disabled={!visibleUnits.length}
                onChange={(e) => setAgencyUnitId(e.target.value)}
              >
                {visibleUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.id} · {compactMoney(u.price)} ({statusNames[u.availability]})
                  </option>
                ))}
                {!visibleUnits.length && <option value="">Chưa có căn được ủy quyền</option>}
              </select>
              <input
                aria-label="Họ tên khách hàng đại lý đăng ký"
                placeholder="Tên khách hàng..."
                value={agencyLeadName}
                onChange={(e) => setAgencyLeadName(e.target.value)}
              />
              <input
                aria-label="Số điện thoại khách hàng"
                placeholder="Số điện thoại..."
                value={agencyLeadPhone}
                onChange={(e) => setAgencyLeadPhone(e.target.value)}
              />
              {(agencyLeadName||agencyLeadPhone)&&!validContact && <small role="status">Nhập họ tên và số di động Việt Nam hợp lệ.</small>}
              <Button
                disabled={busy || !selectedUnit || !validContact}
                onClick={() =>
                  void exec({
                    type: "agency-allocation",
                    action: "register-lead",
                    propertyId: selectedUnit,
                    leadName: agencyLeadName.trim(),
                    leadPhone: agencyLeadPhone.trim().replace(/[ .-]/g,""),
                  })
                }
              >
                Đăng ký khách vào giỏ
              </Button>
            </div>
          )}

          <div className="table-scroll">
            <table className="tw-table">
              <thead>
                <tr>
                  <th>Đại lý</th>
                  <th>Dự án &amp; Mã căn</th>
                  <th>Thời hạn</th>
                  <th>Trạng thái</th>
                  <th>Ghi chú / Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {visibleAllocs.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.agencyName}</strong>
                      <small>{a.agencyId}</small>
                    </td>
                    <td>
                      <code>{a.propertyIds.join(", ")}</code>
                    </td>
                    <td>
                      {a.validFrom} → {a.validUntil}
                    </td>
                    <td>
                      <Badge>{a.status==="REVOKED"?"Đã thu hồi":allocationActive(a,now)?"Đang mở":a.status==="EXPIRED"||Date.parse(a.validUntil+"T23:59:59.999+07:00")<now?"Hết hạn":"Chưa đến kỳ"}</Badge>
                      <small>{(a.commissionBps/100).toLocaleString("vi-VN")}%</small>
                    </td>
                    <td>
                      {role === "channel_manager" && allocationActive(a,now) ? (
                        <Button
                          className="secondary"
                          disabled={busy}
                          onClick={() =>
                            void exec({
                              type: "agency-allocation",
                              action: "revoke",
                              id: a.id,
                              note: "Thu hồi giỏ phân phối theo điều chỉnh đợt bán.",
                            })
                          }
                        >
                          Thu hồi quyền bán
                        </Button>
                      ) : (
                        <small>{a.notes}</small>
                      )}
                    </td>
                  </tr>
                ))}
                {!visibleAllocs.length && (
                  <tr>
                    <td colSpan={5}>
                      Đại lý hiện không có giỏ căn nào còn hiệu lực (đã thu hồi hoặc hết hạn).
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    );
  }

  // R10 Legal — Pre-deposit, Price Legal Check (E01) & Contract Diff
  if (role === "legal") {
    const draftPrices = priceProposals.filter((p) => p.status === "DRAFT");
    return (
      <section className="md-desk" aria-label="Bàn pháp chế và kiểm tra điều kiện mở bán">
        {renderHeaderStrip({
          primaryAction: { label: "Mở hợp đồng & diff", href: "/crm/contracts" },
        })}
        {feedback && <p className="md-feedback" role="status">{feedback}</p>}
        {draftPrices.length > 0 && (
          <div className="md-card">
            <div className="md-card-head">
              <h2>
                <Scale size={17} /> Đề xuất bảng giá chờ Pháp chế kiểm tra điều kiện (E01)
              </h2>
            </div>
            {draftPrices.map((p) => (
              <article key={p.id} className="md-decision-item">
                <div className="md-decision-top">
                  <strong>
                    {p.propertyId} · Phiên bản giá v{p.version} ({money(p.proposedPrice)})
                  </strong>
                  <Badge>Chờ Pháp chế</Badge>
                </div>
                <p>{p.reason}</p>
                <Button
                  disabled={busy}
                  onClick={() =>
                    void exec({
                      type: "price-proposal",
                      action: "legal-check",
                      id: p.id,
                      reason: "Đã kiểm tra điều kiện mở bán mô phỏng và hồ sơ dự án.",
                    })
                  }
                >
                  Xác nhận điều kiện pháp lý → Chuyển duyệt
                </Button>
              </article>
            ))}
          </div>
        )}
      </section>
    );
  }

  // R15 Corporate IT (admin) — Access Control, SoD Conflict Detection & Audit
  if (role === "admin") {
    return (
      <section className="md-desk" aria-label="Bàn quản trị CNTT doanh nghiệp">
        {renderHeaderStrip({
          showFilters: false,
          primaryAction: { label: "Mở ma trận phân quyền", href: "/management/security" },
        })}
        {feedback && <p className="md-feedback" role="status">{feedback}</p>}

        <div className="md-card">
          <div className="md-card-head">
            <h2>
              <ShieldAlert size={17} /> Yêu cầu cấp &amp; thu hồi quyền (Phát hiện xung đột SoD · E10)
            </h2>
            <small>CNTT cấp/thu hồi quyền kỹ thuật — không duyệt tiền hay can thiệp hồ sơ giao dịch</small>
          </div>
          <div className="table-scroll">
            <table className="tw-table">
              <thead>
                <tr>
                  <th>Nhân sự</th>
                  <th>Quyền đề nghị</th>
                  <th>Cảnh báo xung đột SoD</th>
                  <th>Hiệu lực</th>
                  <th>Trạng thái</th>
                  <th>Thao tác CNTT</th>
                </tr>
              </thead>
              <tbody>
                {accessRequests.map((req) => {
                  const emp = data.employees.find((e) => e.id === req.employeeId);
                  return (
                    <tr key={req.id}>
                      <td>
                        <strong>{emp?.name ?? req.employeeId}</strong>
                        <small>{emp?.title ?? emp?.team}</small>
                      </td>
                      <td>
                        <code>{roleCatalog[req.targetRole].code}</code> ·{" "}
                        {roleCatalog[req.targetRole].shortName}
                      </td>
                      <td>
                        {req.conflictWarning ? (
                          <span className="md-delta-neg">
                            <AlertTriangle size={13} /> {req.conflictWarning}
                          </span>
                        ) : (
                          <span className="md-delta-pos">
                            <CheckCircle2 size={13} /> Không xung đột
                          </span>
                        )}
                      </td>
                      <td>{req.expiresAt}</td>
                      <td>
                        <Badge>{req.status}</Badge>
                      </td>
                      <td>
                        <div className="md-inline-actions">
                          {req.status === "PENDING" && (
                            <Button
                              disabled={busy}
                              onClick={() =>
                                void exec({
                                  type: "access-request",
                                  action: "grant",
                                  id: req.id,
                                })
                              }
                            >
                              Cấp có thời hạn
                            </Button>
                          )}
                          {req.status !== "REVOKED" && (
                            <Button
                              className="secondary"
                              disabled={busy}
                              onClick={() =>
                                void exec({
                                  type: "access-request",
                                  action: "revoke",
                                  id: req.id,
                                })
                              }
                            >
                              Thu hồi &amp; ngắt phiên cũ
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    );
  }

  // R16 Buyer — Distinct Account-Wide Schedule vs Unit-Specific Progress (A0302 vs A0204)
  if (scope === "buyer" || role === "buyer") {
    const myVisits = data.appointments.filter(
      a=>a.customerId===session?.id && ["Chờ xác nhận","Đã xác nhận"].includes(a.status) && Date.parse(a.date)>=now
    ).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
    const { mine: myRes, res, ended } = buyerJourney(data, session?.id ?? "", journey);
    const due = !ended && res ? buyerDues(data, res.buyerId)
      .filter(d => d.reservationId===res.id && d.allocatedAmount<d.plannedAmount)
      .sort((a,b)=>a.sequence-b.sequence)[0] : undefined;
    const suffix = res ? "?record=" + encodeURIComponent(res.id) : "";
    return (
      <section className="md-desk" aria-label="Cổng khách hàng theo từng mã căn">
        {renderHeaderStrip({
          showFilters: false,
          primaryAction: { label: "Khám phá thêm dự án", href: "/projects" },
        })}
        <div className="md-kpi-grid">
          <div className="md-kpi-card">
            <small>LỊCH XEM NHÀ TOÀN TÀI KHOẢN</small>
            <strong>
              {myVisits[0] ? `${myVisits[0].propertyId} · ${myVisits[0].status}` : `${myVisits.length} lịch`}
            </strong>
            <p>
              {myVisits[0]
                ? `Thời gian: ${dateTime(myVisits[0].date)}`
                : "Bạn chưa có lịch xem nào sắp tới."}
            </p>
            <Link href="/buyer/appointments">Xem toàn bộ lịch hẹn →</Link>
          </div>
          <div className="md-kpi-card">
            <small>HỒ SƠ GIAO DỊCH THEO MÃ CĂN</small>
            <strong>
              {myRes.length ? myRes.map((r) => r.propertyId).join(", ") : "Chưa giữ căn"}
            </strong>
            <p>
              {res ? "Đang xem căn " + res.propertyId : "Hồ sơ sẽ xuất hiện sau khi bạn giữ căn."}
            </p>
            <Link href={"/buyer/reservations"+suffix}>Mở hồ sơ từng căn →</Link>
          </div>
          <div className="md-kpi-card">
            <small>KỲ THANH TOÁN TIẾP THEO</small>
            <strong>
              {due ? `${due.propertyId} · Còn ${money(due.plannedAmount-due.allocatedAmount)}` : "Không có kỳ thu còn thiếu"}
            </strong>
            <p>{due ? `${due.label} · ${money(due.plannedAmount)} · Đã phân bổ ${money(due.allocatedAmount)} · Hạn ${due.dueDate}` : "Lịch thanh toán được lập khi ký hợp đồng."}</p>
            {res && <Link href={"/buyer/payments"+suffix}>Xem lịch &amp; chứng từ →</Link>}
          </div>
          <div className="md-kpi-card">
            <small>HỖ TRỢ &amp; BÀN GIAO</small>
            <strong>
              {data.tickets.filter((t) => t.customerId === session?.id).length} phiếu hỗ trợ
            </strong>
            <p>Ghi nhận lịch sửa lỗi bàn giao và xác nhận nghiệm thu rõ người phụ trách.</p>
            <Link href={"/buyer/support"+suffix}>Mở hỗ trợ →</Link>
            <Link href={"/buyer/contracts"+suffix+"#delivery"}>Hồ sơ bàn giao →</Link>
          </div>
        </div>
      </section>
    );
  }

  // R13 Support, R14 HR, Platform — Compact Crisp Task Header
  return (
    <section className="md-desk" aria-label={`Bàn làm việc ${meta.name}`}>
      {renderHeaderStrip({
        showFilters: false,
        primaryAction:
          role === "support"
            ? { label: "Mở hàng đợi SLA & bàn giao", href: "/crm/support" }
            : role === "hr"
              ? { label: "Mở sơ đồ nhân sự & chuyển giao", href: "/management/teams" }
              : undefined,
      })}
      {role === "hr" && (
        <div className="md-kpi-grid">
          <div className="md-kpi-card">
            <small>NHÂN SỰ ĐANG HOẠT ĐỘNG</small>
            <strong>
              <UserCheck size={16} /> {data.employees.filter((e) => e.active).length} nhân sự
            </strong>
            <p>Phủ đủ 15 vai nghiệp vụ nội bộ và 2 đơn vị đại lý đối tác</p>
          </div>
          <div className="md-kpi-card">
            <small>HỒ SƠ CẦN RÀ SOÁT TIẾP QUẢN</small>
            <strong>
              <Clock size={16} />{" "}
              {
                data.leads.filter(
                  (l) => !data.employees.some((e) => e.id === l.assignee && e.active),
                ).length
              }{" "}
              hồ sơ vô chủ
            </strong>
            <p>Đảm bảo không thất lạc khách hoặc phiếu SLA khi điều chuyển</p>
          </div>
          <div className="md-kpi-card">
            <small>LỊCH SỬ BÀN GIAO</small>
            <strong>
              <Briefcase size={16} /> {(data.transfers ?? []).length} đợt bàn giao
            </strong>
            <p>Nhân sự không mặc định xem chi tiết tiền hoặc phê duyệt tài chính</p>
          </div>
        </div>
      )}
    </section>
  );
}
