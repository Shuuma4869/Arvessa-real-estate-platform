"use client";
import { useState } from "react";
import Link from "next/link";
import "./enterprise-ui.css";
import { useDemo } from "@/services/store";
import { money, dateTime } from "@/domain/format";
import { paymentPoolSummary } from "@/domain/receivables";
import { handoverStatusNames } from "@/domain/handover";
import { privacyKindNames, privacyStatusNames, type PrivacyRequestKind, type PrivacyRequestStatus } from "@/domain/privacy";
import { Badge, Button, Field } from "@/components/ui";

const INSTALLMENT_LABELS: Record<string, string> = {
  PLANNED: "Kế hoạch",
  OPEN: "Đến hạn",
  PARTIAL: "Thu một phần",
  SETTLED: "Đã tất toán",
  OVERDUE: "Quá hạn",
};
const LEDGER_LABELS: Record<string, string> = {
  CREDIT: "Ghi có",
  ALLOCATION: "Phân bổ kỳ",
  REFUND: "Hoàn tiền",
  REVERSAL: "Bút toán đảo",
};
const COMMISSION_LABELS: Record<string, string> = {
  ACCRUED: "Tạm tính",
  APPROVED: "Đã duyệt",
  PAID: "Đã chi",
};
const SEVERITY_LABELS: Record<string, string> = {
  LOW: "Nhẹ",
  MEDIUM: "Trung bình",
  HIGH: "Cao",
};
function shortRef(id: string, prefix: string): string {
  const parts = id.split("-");
  const tail = parts[parts.length - 1];
  return id.length > 16 ? `${prefix}-${tail.padStart(2, "0")}` : id;
}

export function BuyerTransactionStepper() {
  const { data, session } = useDemo();
  if (!session || session.role !== "buyer") return null;

  const hasFavorite = data.favorites.length > 0;
  const hasVisit = data.appointments.some((a) => a.customerId === session.id && a.status !== "Đã hủy");
  const hasQuote = (data.quotes ?? []).some((q) => q.buyer === session.id);
  const myRes = data.reservations.filter((r) => r.buyerId === session.id);
  const hasHold = myRes.length > 0;
  const hasDeposit = myRes.some((r) => ["DEPOSIT_CONFIRMED", "CONTRACT_PENDING", "CONTRACT_COMPLETED"].includes(r.status));
  const hasContract = data.contracts.some((c) => c.customerId === session.id && c.status === "Đã ký demo");
  const hasHandover = (data.handovers ?? []).some((h) => h.buyerId === session.id && h.status === "DELIVERED");

  const steps = [
    { label: "Khám phá", done: hasFavorite, href: "/discover" },
    { label: "Tham quan", done: hasVisit, href: "/buyer/appointments" },
    { label: "Báo giá", done: hasQuote || hasHold, href: "/buyer/dashboard" },
    { label: "Giữ căn", done: hasHold, href: "/buyer/reservations" },
    { label: "Đặt cọc", done: hasDeposit, href: "/buyer/payments" },
    { label: "Hợp đồng", done: hasContract, href: "/buyer/contracts" },
    { label: "Bàn giao", done: hasHandover, href: "/buyer/contracts" },
  ];
  const currentIdx = steps.findIndex((s) => !s.done);

  return (
    <section aria-label="Tiến trình giao dịch của bạn" className="buyer-stepper">
      {steps.map((step, i) => {
        const state = step.done ? "done" : i === currentIdx ? "current" : "pending";
        return (
          <Link key={step.label} href={step.href} className="buyer-step" data-state={state}>
            <small>Bước {i + 1}</small>
            <strong>{step.label}</strong>
          </Link>
        );
      })}
    </section>
  );
}

export function FinanceReceivablesWorkbench() {
  const { data, session, run, notify } = useDemo();
  const [reason, setReason] = useState("Điều chỉnh đối chiếu sổ phụ độc lập");
  const [payoutRef, setPayoutRef] = useState("UNC-DEMO-2026");

  const receivables = data.receivables ?? [];
  const ledger = data.ledger ?? [];
  const commissions = data.commissions ?? [];
  const poolPayments = data.payments.filter((p) =>
    ["CONFIRMED", "REFUND_REQUESTED", "REFUND_APPROVED"].includes(p.status),
  );

  if (!receivables.length && !ledger.length && !commissions.length) return null;

  return (
    <section className="panel" style={{ marginTop: 24 }} aria-label="Sổ công nợ, quỹ số dư chung và hoa hồng">
      <div className="panel-header">
        <div>
          <small className="eyebrow">QUẢN TRỊ CÔNG NỢ &amp; SỔ CÁI</small>
          <h2>Quỹ số dư chung, tiến độ 4 đợt &amp; hoa hồng</h2>
        </div>
        <Badge>{receivables.length} kỳ thu</Badge>
      </div>

      {poolPayments.map((payment) => {
        const pool = paymentPoolSummary(payment, ledger);
        const total = Math.max(1, pool.confirmedAmount);
        const allocPct = Math.round((pool.allocatedTotal / total) * 100);
        const refundPct = Math.round((pool.refundCommitted / total) * 100);
        return (
          <div key={payment.id} className="pool-meter">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <strong title={payment.id}>Giao dịch {shortRef(payment.id, "GD")}</strong>
              <span>Tổng xác nhận: <b>{money(pool.confirmedAmount)}</b></span>
            </div>
            <div className="pool-bar" role="img" aria-label={`Đã phân bổ ${allocPct}%, Đang hoàn ${refundPct}%`}>
              <span style={{ width: `${allocPct}%`, background: "linear-gradient(90deg, #0d9488, #14b8a6)" }} />
              <span style={{ width: `${refundPct}%`, background: "linear-gradient(90deg, #d97706, #f59e0b)" }} />
            </div>
            <div className="pool-legend">
              <span>Đã phân bổ kỳ: <b>{money(pool.allocatedTotal)}</b> ({allocPct}%)</span>
              <span>Cam kết hoàn: <b>{money(pool.refundCommitted)}</b> ({refundPct}%)</span>
              <span>Khả dụng còn lại: <b>{money(pool.availablePool)}</b></span>
            </div>
          </div>
        );
      })}

      {receivables.length > 0 && (
        <div className="installment-list" style={{ marginTop: 16 }}>
          {receivables.map((item) => (
            <div key={item.id} className="installment-item">
              <div>
                <strong>{item.label}</strong>
                <small>{item.percent}% · Hạn {item.dueDate} · {INSTALLMENT_LABELS[item.status] ?? item.status}</small>
              </div>
              <div className="installment-amount">
                <strong>{money(item.plannedAmount)}</strong>
                <small>Đã thu: {money(item.allocatedAmount)}</small>
              </div>
            </div>
          ))}
        </div>
      )}

      {ledger.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>Sổ cái bất biến ({ledger.length} bút toán)</h3>
          <div className="actions" style={{ marginBottom: 10 }}>
            <Field label="Lý do đảo bút toán (Maker-Checker)">
              <input value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          </div>
          <div className="installment-list">
            {ledger.map((entry) => (
              <div key={entry.id} className="installment-item">
                <div>
                  <strong title={entry.id}>
                    {LEDGER_LABELS[entry.kind] ?? entry.kind} · {shortRef(entry.id, "BT")}
                  </strong>
                  <small>
                    {entry.reason} · {entry.actorId} · {dateTime(entry.at)}
                    {entry.referenceId ? ` · Liên kết ${entry.referenceId}` : ""}
                    {entry.reversed ? " · Đã đảo" : ""}
                  </small>
                </div>
                <div className="actions">
                  <strong>{money(entry.amount)}</strong>
                  {session?.role === "finance" && entry.kind === "ALLOCATION" && !entry.reversed && (
                    <Button
                      className="secondary"
                      disabled={entry.actorId === session.id}
                      title={entry.actorId === session.id ? "Người lập không được tự đảo bút toán" : "Lập bút toán đảo độc lập"}
                      onClick={() => {
                        void run({
                          type: "reverse-ledger",
                          entryId: entry.id,
                          reason,
                          key: `rev-${entry.id}-${Date.now()}`,
                        }).catch((e) => notify(e instanceof Error ? e.message : "Không thể đảo bút toán."));
                      }}
                    >
                      Đảo bút toán
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {commissions.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>Hoa hồng bán hàng (1% · chia 60/40)</h3>
          <div className="actions" style={{ marginBottom: 10 }}>
            <Field label="Mã chứng từ chi hoa hồng">
              <input value={payoutRef} onChange={(e) => setPayoutRef(e.target.value)} />
            </Field>
          </div>
          <div className="installment-list">
            {commissions.map((comm) => (
              <div key={comm.id} className="installment-item">
                <div>
                  <strong>Căn {comm.propertyId} · Quỹ {money(comm.totalPool)}</strong>
                  <small>
                    {comm.splits.map((s) => `${s.roleLabel} (${s.sharePercent}%): ${money(s.amount)}`).join(" · ")}
                    {comm.payoutRef ? ` · ${comm.payoutRef}` : ""}
                  </small>
                </div>
                <div className="actions">
                  <Badge>{COMMISSION_LABELS[comm.status] ?? comm.status}</Badge>
                  {session?.role === "finance" && comm.status === "ACCRUED" && (
                    <Button
                      className="secondary"
                      onClick={() => {
                        void run({ type: "commission", id: comm.id, action: "approve" }).catch((e) =>
                          notify(e instanceof Error ? e.message : "Không duyệt được hoa hồng."),
                        );
                      }}
                    >
                      Duyệt quỹ
                    </Button>
                  )}
                  {session?.role === "finance" && comm.status === "APPROVED" && (
                    <Button
                      disabled={comm.approvedById === session.id}
                      onClick={() => {
                        void run({ type: "commission", id: comm.id, action: "pay", payoutRef }).catch((e) =>
                          notify(e instanceof Error ? e.message : "Không chi được hoa hồng."),
                        );
                      }}
                    >
                      Xác nhận chi
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function HandoverWarrantyPanel() {
  const { data, session, run, notify } = useDemo();
  const [room, setRoom] = useState("Phòng khách");
  const [note, setNote] = useState("");
  const handovers = (data.handovers ?? []).filter(
    (h) => session?.role !== "buyer" || h.buyerId === session.id,
  );
  if (!handovers.length) return null;

  return (
    <section className="panel" style={{ marginTop: 24 }} aria-label="Bàn giao căn hộ và bảo hành 24 tháng">
      <div className="panel-header">
        <div>
          <small className="eyebrow">HANDOVER &amp; WARRANTY</small>
          <h2>Bàn giao &amp; danh sách tồn tại</h2>
        </div>
        <Badge>{handovers.length} hồ sơ</Badge>
      </div>
      {handovers.map((h) => (
        <article key={h.id} style={{ borderTop: "1px solid var(--line)", paddingTop: 14, marginTop: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <div>
              <strong>Căn {h.propertyId} · Hẹn {h.scheduledDate}</strong>
              <small style={{ display: "block" }}>
                {handoverStatusNames[h.status]}
                {h.warrantyUntil ? ` · Hạn BH: ${new Date(h.warrantyUntil).toISOString().slice(0, 10)}` : ""}
              </small>
            </div>
            {(session?.role === "support" || session?.role === "manager") && h.status !== "DELIVERED" && (
              <Button
                onClick={() => {
                  void run({ type: "handover", id: h.id, action: "complete-delivery" }).catch((e) =>
                    notify(e instanceof Error ? e.message : "Chưa thể hoàn tất bàn giao."),
                  );
                }}
              >
                Hoàn tất bàn giao
              </Button>
            )}
          </div>
          <div className="installment-list" style={{ marginTop: 12 }}>
            {h.snags.map((s) => (
              <div key={s.id} className="installment-item">
                <div>
                  <strong>{s.room} · Mức độ: {SEVERITY_LABELS[s.severity] ?? s.severity}</strong>
                  <small>{s.note}</small>
                </div>
                <div className="actions">
                  <Badge>{s.status === "RESOLVED" ? "Đã khắc phục" : "Đang mở"}</Badge>
                  {(session?.role === "support" || session?.role === "manager") && s.status === "OPEN" && (
                    <Button
                      className="secondary"
                      onClick={() => {
                        void run({ type: "handover", id: h.id, action: "resolve-snag", snagId: s.id }).catch((e) =>
                          notify(e instanceof Error ? e.message : "Lỗi xử lý."),
                        );
                      }}
                    >
                      Đánh dấu xong
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {h.status !== "DELIVERED" && (
            <div className="actions" style={{ marginTop: 12, flexWrap: "wrap" }}>
              <input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Khu vực / phòng" aria-label="Khu vực tồn tại" />
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Mô tả hạng mục cần kiểm tra..." aria-label="Mô tả tồn tại" />
              <Button
                className="secondary"
                onClick={() => {
                  if (!note.trim()) return;
                  void run({ type: "handover", id: h.id, action: "add-snag", room, note, severity: "MEDIUM" })
                    .then(() => setNote(""))
                    .catch((e) => notify(e instanceof Error ? e.message : "Lỗi gửi tồn tại."));
                }}
              >
                Ghi nhận tồn tại
              </Button>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}

export function PrivacyDsrPanel() {
  const { data, session, run, notify } = useDemo();
  const [kind, setKind] = useState<PrivacyRequestKind>("ACCESS");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("Đã rà soát và lưu biên bản theo PDPL 91/2025.");
  const requests = (data.privacyRequests ?? []).filter(
    (r) => session?.role !== "buyer" || r.buyerId === session.id,
  );
  if (!session) return null;

  return (
    <section className="panel" style={{ marginTop: 24 }} aria-label="Yêu cầu quyền dữ liệu cá nhân PDPL 91/2025">
      <div className="panel-header">
        <div>
          <small className="eyebrow">PDPL 91/2025/QH15 · DSR QUEUE</small>
          <h2>Yêu cầu chủ thể dữ liệu</h2>
        </div>
        <Badge>{requests.length} yêu cầu</Badge>
      </div>
      {session.role === "buyer" && (
        <div className="actions" style={{ flexWrap: "wrap", marginBottom: 14 }}>
          <select aria-label="Loại yêu cầu PDPL" value={kind} onChange={(e) => setKind(e.target.value as PrivacyRequestKind)}>
            {(Object.keys(privacyKindNames) as PrivacyRequestKind[]).map((k) => (
              <option key={k} value={k}>{privacyKindNames[k]}</option>
            ))}
          </select>
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do yêu cầu dữ liệu..." aria-label="Lý do yêu cầu PDPL" />
          <Button
            onClick={() => {
              if (!reason.trim()) return;
              void run({ type: "privacy-request", action: "submit", kind, reason })
                .then(() => setReason(""))
                .catch((e) => notify(e instanceof Error ? e.message : "Lỗi gửi yêu cầu."));
            }}
          >
            Gửi yêu cầu
          </Button>
        </div>
      )}
      {requests.length === 0 ? (
        <p className="fine-print">Chưa có yêu cầu chủ thể dữ liệu nào.</p>
      ) : (
        <div className="installment-list">
          {requests.map((r) => (
            <div key={r.id} className="installment-item">
              <div>
                <strong>{privacyKindNames[r.kind]} · {r.id}</strong>
                <small>{r.reason} · {dateTime(r.createdAt)}</small>
                {r.resolutionNote && <small>Kết quả: {r.resolutionNote}</small>}
              </div>
              <div className="actions">
                <Badge>{privacyStatusNames[r.status]}</Badge>
                {["admin", "legal"].includes(session.role) && r.status === "OPEN" && (
                  <>
                    <input value={note} onChange={(e) => setNote(e.target.value)} aria-label="Ghi chú giải quyết PDPL" style={{ maxWidth: 200 }} />
                    {(["FULFILLED", "RETAINED_BY_LAW"] as PrivacyRequestStatus[]).map((st) => (
                      <Button
                        key={st}
                        className="secondary"
                        onClick={() => {
                          void run({ type: "privacy-request", id: r.id, action: "resolve", status: st, resolutionNote: note }).catch((e) =>
                            notify(e instanceof Error ? e.message : "Lỗi xử lý."),
                          );
                        }}
                      >
                        {st === "FULFILLED" ? "Hoàn tất" : "Lưu theo luật"}
                      </Button>
                    ))}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
