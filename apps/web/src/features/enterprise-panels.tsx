"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import "./enterprise-ui.css";
import { useDemo } from "@/services/store";
import { commissionPartiesValid } from "@/domain/commission";
import { activeStaff } from "@/domain/staff";
import { money, dateTime, contractCode } from "@/domain/format";
import { buyerDues, buyerJourney } from "@/domain/operations";
import { paymentPoolSummary } from "@/domain/receivables";
import { handoverStatusNames } from "@/domain/handover";
import {
  privacyKindNames,
  privacyStatusNames,
  type PrivacyRequestKind,
  type PrivacyRequestStatus,
} from "@/domain/privacy";
import { Badge, Button, Field } from "@/components/ui";

const INSTALLMENT_LABELS: Record<string, string> = {
  PLANNED: "Kế hoạch",
  OPEN: "Đến hạn",
  PARTIAL: "Thu một phần",
  SETTLED: "Đã tất toán",
  OVERDUE: "Quá hạn",
};
const LEDGER_LABELS: Record<string, string> = {
  ADJUSTMENT: "Điều chỉnh cọc",
  CREDIT: "Ghi có",
  ALLOCATION: "Phân bổ kỳ",
  REFUND: "Hoàn tiền",
  REVERSAL: "Bút toán đảo",
};
const COMMISSION_LABELS: Record<string, string> = {
  UNASSIGNED: "Chờ phân công",
  ACCRUED: "Tạm tính",
  APPROVED: "Đã duyệt",
  CLAWBACK: "Thu hồi",
  PAID: "Đã chi",
};
const SEVERITY_LABELS: Record<string, string> = {
  LOW: "Nhẹ",
  MEDIUM: "Trung bình",
  HIGH: "Cao",
};
export function BuyerTransactionStepper() {
  const { data, session } = useDemo();
  if (!session || session.role !== "buyer") return null;

  const { mine, res, ended, done, visit, quote } = buyerJourney(
    data,
    session.id,
    useDemo.getState().journey,
  );
  const suffix = res ? "?record=" + encodeURIComponent(res.id) : "";
  const steps = [
    "Khám phá",
    "Tham quan",
    "Báo giá",
    "Giữ căn",
    "Đặt cọc",
    "Hợp đồng",
    "Bàn giao",
  ].map((label, i) => ({
    label,
    done: done[i],
    href: [
      res ? "/properties/" + res.propertyId : "/discover",
      "/buyer/appointments" + (visit ? "?visit=" + visit.id : ""),
      "#buyer-quote",
      "/buyer/reservations" + suffix,
      "/buyer/payments" + suffix,
      "/buyer/contracts" + suffix,
      "/buyer/contracts" + suffix + "#delivery",
    ][i],
  }));
  const currentIdx = ended
    ? -1
    : !res
      ? 0
      : done.findIndex((v, i) => i >= 3 && !v);
  return (
    <>
      {res && (
        <label>
          Hồ sơ đang xem{" "}
          <select
            value={res.id}
            onChange={(e) => useDemo.getState().chooseJourney(e.target.value)}
          >
            {mine.map((r) => (
              <option key={r.id} value={r.id}>
                {r.propertyId} · Hồ sơ #{r.id.replace(/^hold-/, "").slice(-6).toUpperCase()}
              </option>
            ))}
          </select>{" "}
          {ended ? "Đã kết thúc" : ""}
        </label>
      )}
      <section
        aria-label="Tiến trình giao dịch của bạn"
        className="buyer-stepper"
      >
        {steps.map((step, i) => {
          const state = step.done
            ? "done"
            : i === currentIdx
              ? "current"
              : "pending";
          return (
            <Link
              key={step.label}
              href={step.href}
              className="buyer-step"
              data-state={state}
            >
              <small>Bước {i + 1}</small>
              <strong>{step.label}</strong>
              <small>{step.done?"Hoàn tất":ended?"Đã đóng":i===1||i===2?"Tùy chọn":i===currentIdx?"Bước tiếp theo":"Chưa đến bước"}</small>
            </Link>
          );
        })}
      </section>
      <p id="buyer-quote">
        Tham quan và báo giá là tùy chọn.{" "}
        {quote
          ? "Báo giá " + quote.id + " · " + money(quote.price)
          : "Chưa có báo giá đã chấp thuận cho lịch này."}
      </p>
    </>
  );
}

export function FinanceReceivablesWorkbench({ record }: { record?: string }) {
  const { data, session, run, notify } = useDemo();
  const [reason, setReason] = useState("Điều chỉnh đối chiếu sổ phụ độc lập");
  const [payoutRef, setPayoutRef] = useState("UNC-DEMO-2026");

  if (!session) return null;
  if (session.role === "buyer") {
    const dues = buyerDues(data, session.id).filter(
      (d) => !record || d.reservationId === record,
    );
    return dues.length ? (
      <section className="panel">
        <h2>Lịch thanh toán của tôi</h2>
        <div className="installment-list">
          {dues.map((d) => (
            <article className="installment-item" key={d.id}>
              <div>
                <strong>
                  {d.propertyId} · {d.label}
                </strong>
                <small>
                  {d.dueDate} · {INSTALLMENT_LABELS[d.status]}
                </small>
              </div>
              <div>
                {money(d.plannedAmount)}
                <small>
                  Đã thu {money(d.allocatedAmount)} · Còn{" "}
                  {money(d.plannedAmount - d.allocatedAmount)}
                </small>
              </div>
            </article>
          ))}
        </div>
      </section>
    ) : null;
  }
  if (session.role !== "finance") return null;
  const receivables = data.receivables ?? [];
  const ledger = data.ledger ?? [];
  const reversed = (id: string) =>
    ledger.some((e) => e.kind === "REVERSAL" && e.referenceId === id);
  const commissions = data.commissions ?? [];
  const balances = new Map<string, { before: number; after: number }>();
  const running = new Map<string, number>();
  for (const item of ledger.slice().reverse()) {
    const before = running.get(item.paymentId) ?? 0;
    const after =
      before +
      (["REFUND", "ALLOCATION"].includes(item.kind)
        ? -item.amount
        : item.amount);
    balances.set(item.id, { before, after });
    running.set(item.paymentId, after);
  }
  const poolPayments = data.payments.filter((p) =>
    ["CONFIRMED", "REFUND_REQUESTED", "REFUND_APPROVED", "REFUNDED"].includes(
      p.status,
    ),
  );

  if (!receivables.length && !ledger.length && !commissions.length) return null;

  return (
    <section
      className="panel"
      style={{ marginTop: 24 }}
      aria-label="Sổ công nợ, quỹ số dư chung và hoa hồng"
    >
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
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <strong title={payment.id}>
                Căn{" "}
                {
                  data.reservations.find((r) => r.id === payment.reservationId)
                    ?.propertyId
                }{" "}
                · Giao dịch {payment.id}
              </strong>
              <span>
                Tổng xác nhận: <b>{money(pool.confirmedAmount)}</b>
              </span>
            </div>
            <div
              className="pool-bar"
              role="img"
              aria-label={`Đã phân bổ ${allocPct}%, Đang hoàn ${refundPct}%`}
            >
              <span
                style={{
                  width: `${allocPct}%`,
                  background: "linear-gradient(90deg, #0d9488, #14b8a6)",
                }}
              />
              <span
                style={{
                  width: `${refundPct}%`,
                  background: "linear-gradient(90deg, #d97706, #f59e0b)",
                }}
              />
            </div>
            <div className="pool-legend">
              <span>
                Đã phân bổ kỳ: <b>{money(pool.allocatedTotal)}</b> ({allocPct}%)
              </span>
              <span>
                Cam kết hoàn: <b>{money(pool.refundCommitted)}</b> ({refundPct}
                %)
              </span>
              <span>
                Khả dụng còn lại: <b>{money(pool.availablePool)}</b>
              </span>
            </div>
            {pool.availablePool > 0 &&
              receivables
                .filter(
                  (d) =>
                    d.reservationId === payment.reservationId &&
                    d.allocatedAmount < d.plannedAmount,
                )
                .map((d) => (
                  <form
                    key={d.id}
                    className="actions"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const values = new FormData(form);
                      void run({
                        type: "allocate",
                        paymentId: payment.id,
                        installmentId: d.id,
                        amount: Number(values.get("amount")),
                        reason: String(values.get("reason")),
                        key: crypto.randomUUID(),
                      })
                        .then(() => form.reset())
                        .catch((e) => notify(e.message));
                    }}
                  >
                    <label>
                      {d.label}
                      <input
                        required
                        type="number"
                        name="amount"
                        min={1}
                        max={Math.min(
                          pool.availablePool,
                          d.plannedAmount - d.allocatedAmount,
                        )}
                        placeholder="Số tiền (₫)"
                      />
                    </label>
                    <input name="reason" required aria-label="Lý do phân bổ" />
                    <Button type="submit">Phân bổ</Button>
                  </form>
                ))}
          </div>
        );
      })}

      {receivables.length > 0 && (
        <div className="installment-list" style={{ marginTop: 16 }}>
          {receivables.map((item) => (
            <div key={item.id} className="installment-item">
              <div>
                <strong>
                  {item.id} · {item.label}
                </strong>
                <small>
                  {item.percent}% · Hạn {item.dueDate} ·{" "}
                  {INSTALLMENT_LABELS[item.status] ?? item.status}
                </small>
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
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
          </div>
          <div className="installment-list">
            {ledger.map((entry) => {
              const actorName =
                data.employees.find((e) => e.id === entry.actorId)?.name ??
                data.customers.find((c) => c.id === entry.actorId)?.name ??
                entry.actorId;
              const metaParts = [
                `Số dư đã ghi sổ ${money(balances.get(entry.id)!.before)} → ${money(balances.get(entry.id)!.after)}`,
                entry.paymentId,
                entry.installmentId,
                entry.reason,
                actorName,
                dateTime(entry.at),
                entry.referenceId ? `Liên kết ${entry.referenceId}` : "",
                entry.reversed || reversed(entry.id) ? "Đã đảo" : "",
              ].filter(Boolean);
              return (
              <div key={entry.id} className="installment-item">
                <div>
                  <strong title={entry.id}>
                    {LEDGER_LABELS[entry.kind] ?? entry.kind} · {entry.id}
                  </strong>
                  <small>{metaParts.join(" · ")}</small>
                </div>
                <div className="actions">
                  <button
                    className="text-button"
                    onClick={() =>
                      void navigator.clipboard?.writeText(entry.id)
                        .then(() => notify("Đã sao chép " + entry.id))
                        .catch(() => notify(entry.id))
                    }
                  >
                    Sao chép mã
                  </button>
                  <strong>{money(entry.amount)}</strong>
                  {session?.role === "finance" &&
                    entry.kind === "ALLOCATION" &&
                    !(entry.reversed || reversed(entry.id)) && (
                      <Button
                        className="secondary"
                        disabled={entry.actorId === session.id}
                        title={
                          entry.actorId === session.id
                            ? "Người lập không được tự đảo bút toán"
                            : "Lập bút toán đảo độc lập"
                        }
                        onClick={() => {
                          void run({
                            type: "reverse-ledger",
                            entryId: entry.id,
                            reason,
                            key: `rev-${entry.id}-${Date.now()}`,
                          }).catch((e) =>
                            notify(
                              e instanceof Error
                                ? e.message
                                : "Không thể đảo bút toán.",
                            ),
                          );
                        }}
                      >
                        Đảo bút toán
                      </Button>
                    )}
                </div>
              </div>
            );})}
          </div>
        </div>
      )}

      {commissions.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>Hoa hồng bán hàng (1% · chia 60/40)</h3>
          <div className="actions" style={{ marginBottom: 10 }}>
            <Field label="Mã chứng từ chi hoa hồng">
              <input
                value={payoutRef}
                onChange={(e) => setPayoutRef(e.target.value)}
              />
            </Field>
          </div>
          <div className="installment-list">
            {commissions.map((comm) => {
              const valid = commissionPartiesValid(data.employees,comm);
              const pending = !valid && !["PAID","CLAWBACK"].includes(comm.status);
              return (
              <div key={comm.id} className="installment-item">
                <div>
                  <strong>
                    Căn {comm.propertyId} · Quỹ {money(comm.totalPool)}
                  </strong>
                  <small>
                    {comm.splits
                      .map(
                        (s) =>
                          `${s.roleLabel} · ${data.employees.find(e=>e.id===s.employeeId)?.name ?? "Chưa xác định"} [${s.employeeId}] (${s.sharePercent}%): ${money(s.amount)}`,
                      )
                      .join(" · ")}
                    {comm.payoutRef ? ` · ${comm.payoutRef}` : ""}
                  </small>
                </div>
                <div className="actions">
                  <Badge>{pending ? "Chờ phân công" : COMMISSION_LABELS[comm.status] ?? comm.status}</Badge>
                  {!valid && !pending && <small>Đối chiếu người hưởng với lịch sử nhân sự trước khi xử lý.</small>}
                  {pending && <form className="actions" onSubmit={e=>{
                    e.preventDefault();
                    const form=new FormData(e.currentTarget);
                    void run({type:"commission",id:comm.id,action:"assign",sellerId:String(form.get("seller")),leaderId:String(form.get("leader"))}).catch(e=>notify(e.message))
                  }}>
                    {(["sales","leader"] as const).map((role,i)=><Field key={role} label={i?"Trưởng nhóm nhận 40%":"Chuyên viên nhận 60%"}>
                      <select name={i?"leader":"seller"} required defaultValue="">
                        <option value="">Chọn người hưởng</option>
                        {activeStaff(data.employees,role).map(e=><option key={e.id} value={e.id}>{e.name} · {e.team} · {e.id}</option>)}
                      </select>
                    </Field>)}
                    <Button type="submit">Lưu phân công</Button>
                  </form>}
                  {comm.clawbackReason}
                  {comm.status === "PAID" && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const reason = String(
                          new FormData(e.currentTarget).get("reason"),
                        );
                        void run({
                          type: "commission",
                          id: comm.id,
                          action: "clawback",
                          reason,
                        }).catch((e) => notify(e.message));
                      }}
                    >
                      <input
                        aria-label="Lý do thu hồi"
                        required
                        name="reason"
                      />
                      <Button type="submit">Thu hồi</Button>
                    </form>
                  )}
                  {valid && comm.status === "ACCRUED" && (
                    <Button
                      className="secondary"
                      onClick={() => {
                        void run({
                          type: "commission",
                          id: comm.id,
                          action: "approve",
                        }).catch((e) =>
                          notify(
                            e instanceof Error
                              ? e.message
                              : "Không duyệt được hoa hồng.",
                          ),
                        );
                      }}
                    >
                      Duyệt quỹ
                    </Button>
                  )}
                  {valid && comm.status === "APPROVED" && (
                      <Button
                        disabled={comm.approvedById === session.id}
                        onClick={() => {
                          void run({
                            type: "commission",
                            id: comm.id,
                            action: "pay",
                            payoutRef,
                          }).catch((e) =>
                            notify(
                              e instanceof Error
                                ? e.message
                                : "Không chi được hoa hồng.",
                            ),
                          );
                        }}
                      >
                        Xác nhận chi
                      </Button>
                    )}
                </div>
              </div>
            )})}
          </div>
        </div>
      )}
    </section>
  );
}

export function HandoverWarrantyPanel({ record }: { record?: string }) {
  const { data, session, run, notify } = useDemo();
  const target = useRef<HTMLElement>(null);
  useEffect(()=>{
    if (location.hash === "#delivery") {
      target.current?.focus({preventScroll:true});
      target.current?.scrollIntoView({block:"center"});
    }
  },[record,session?.id]);
  const handovers = (data.handovers ?? []).filter(
    (h) =>
      session?.role !== "buyer" ||
      (h.buyerId === session.id && (!record || h.reservationId === record)),
  );
  const reservation =
    session?.role === "buyer"
      ? record
        ? data.reservations.find(
            (r) => r.id === record && r.buyerId === session.id,
          )
        : data.reservations.find(
            (r) =>
              r.buyerId === session.id &&
              data.contracts.some(
                (c) =>
                  c.reservationId === r.id &&
                  c.status === "Đã ký demo" &&
                  !handovers.some((h) => h.contractId === c.id),
              ),
          )
      : undefined;
  const contract =
    reservation &&
    data.contracts.find(
      (c) => c.reservationId === reservation.id && c.status === "Đã ký demo",
    );
  if (
    !session ||
    !["support", "buyer", "legal", "manager", "admin"].includes(session.role)
  )
    return null;
  const unscheduled = ["support", "manager", "legal"].includes(session.role)
    ? data.contracts.filter(
        (c) =>
          c.status === "Đã ký demo" &&
          !handovers.some((h) => h.contractId === c.id),
      )
    : [];
  if (!handovers.length && !unscheduled.length && session.role!=="buyer") return null;

  return (
    <section
      ref={target} tabIndex={-1} id="delivery"
      className="panel"
      style={{ marginTop: 24 }}
      aria-label="Bàn giao căn hộ và bảo hành 24 tháng"
    >
      <div className="panel-header">
        <div>
          <small className="eyebrow">Bàn giao và bảo hành</small>
          <h2>Bàn giao &amp; danh sách tồn tại</h2>
        </div>
        <Badge>{handovers.length} hồ sơ</Badge>
      </div>
      {session.role==="buyer" && (!handovers.length || (contract && !handovers.some(h=>h.contractId===contract.id))) && <div className="delivery-state">
        <h3>{contract ? "Chờ CSKH lập lịch" : record && !reservation ? "Không tìm thấy hồ sơ" : "Chưa có lịch bàn giao"}</h3>
        {reservation && <p>Căn {reservation.propertyId}{contract && <> · {contractCode(contract.id)} · Phiên bản {contract.version}</>}</p>}
        {contract ? <Link href={"/buyer/support?handover="+encodeURIComponent(contract.id)}>Liên hệ CSKH để hẹn ngày bàn giao →</Link>
        : <p>Lịch bàn giao sẽ hiển thị sau khi hợp đồng được ký và CSKH xác nhận ngày hẹn. <Link href="/buyer/dashboard">Xem tiến trình</Link></p>}
      </div>}
      {unscheduled.map((c) => (
        <form
          key={c.id}
          className="actions"
          onSubmit={(e) => {
            e.preventDefault();
            const date = String(new FormData(e.currentTarget).get("date"));
            void run({
              type: "handover",
              action: "schedule",
              contractId: c.id,
              date,
            }).catch((e) => notify(e.message));
          }}
        >
          <label>
            Hẹn bàn giao{" "}
            {
              data.reservations.find((r) => r.id === c.reservationId)
                ?.propertyId
            }
            <input name="date" type="date" required />
          </label>
          <Button type="submit">Lập lịch bàn giao</Button>
        </form>
      ))}
      {handovers.map((h) => {
        const version=h.revision??1;
        const owner=data.employees.find(e=>e.id===h.assignee)?.name ?? "Chờ phân công";
        const recordText=[
          "ARVESSA · BIÊN BẢN MÔ PHỎNG · KHÔNG CÓ GIÁ TRỊ PHÁP LÝ",
          `Căn ${h.propertyId} · Hợp đồng ${contractCode(h.contractId)} · Bản ${version}`,
          "Người nhận · "+(data.customers.find(c=>c.id===h.buyerId)?.name ?? "Chưa xác minh"),
          `Lịch hẹn ${h.scheduledDate} · Phụ trách ${owner}`,
          handoverStatusNames[h.status],
          h.deliveredAt ? "Đã bàn giao "+dateTime(h.deliveredAt) : "Đang chuẩn bị bàn giao",
          h.readings ? `Điện ${h.readings.power} kWh · Nước ${h.readings.water} m³ · ${h.readings.keys} chìa khóa\n${h.readings.equipment}` : "Chưa kiểm đếm vật tư",
          ...h.snags.flatMap((s,i)=>[`${i+1}. ${s.room} · ${s.note} · ${s.acceptedAt?"Đã nghiệm thu":s.status==="OPEN"?"Đang mở":"Chờ khách xác nhận"}`,
             ...(s.changes??[]).map(c=>dateTime(c.at)+" · "+c.message)]),
          h.warrantyUntil ? "Bảo hành đến "+dateTime(h.warrantyUntil) : "Bảo hành 24 tháng từ ngày bàn giao",
        ].join("\n");
        return (
        <article
          key={h.id}
          style={{
            borderTop: "1px solid var(--line)",
            paddingTop: 14,
            marginTop: 12,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            <div>
              <strong>
                Căn {h.propertyId} · Hẹn {h.scheduledDate}
              </strong>
              <small style={{ display: "block" }}>
                {handoverStatusNames[h.status]}
                {h.warrantyUntil
                  ? ` · Hạn BH: ${new Date(h.warrantyUntil).toISOString().slice(0, 10)}`
                  : ""}
              </small>
            </div>
            {(session?.role === "support" || session?.role === "manager") &&
              h.status !== "DELIVERED" && (
                <Button
                  onClick={() => {
                    void run({
                      type: "handover",
                      id: h.id,
                      action: "complete-delivery",revision:version,
                    }).catch((e) =>
                      notify(
                        e instanceof Error
                          ? e.message
                          : "Chưa thể hoàn tất bàn giao.",
                      ),
                    );
                  }}
                >
                  Hoàn tất bàn giao
                </Button>
              )}
          </div>
          <details className="record-sheet">
            <summary>Biên bản căn {h.propertyId} · Bản {version} · {owner}</summary>
            <pre>{recordText}</pre>
            <a download={`Ban-giao-${h.propertyId}-v${version}.txt`} href={"data:text/plain;charset=utf-8,"+encodeURIComponent(recordText)}>Tải biên bản mẫu</a>
            {session.role==="buyer" && <> · <Link href={"/buyer/support?handover="+encodeURIComponent(h.contractId)}>Liên hệ CSKH</Link></>}
          </details>
          {["support","manager"].includes(session.role) && h.status!=="DELIVERED" &&
            <form className="record-sheet" onSubmit={e=>{
              e.preventDefault();
              const fd=new FormData(e.currentTarget);
              void run({type:"handover",id:h.id,revision:version,action:"checklist",keys:String(fd.get("keys")),power:String(fd.get("power")),water:String(fd.get("water")),equipment:String(fd.get("equipment"))}).then(r=>notify(r.message)).catch(e=>notify(e.message));
            }}>
              <div className="form-grid">{(["keys","power","water","equipment"] as const).map((k,i)=><label key={k}>{["Số chìa khóa","Điện (kWh)","Nước (m³)","Thiết bị và số sê-ri"][i]}<input name={k} required defaultValue={h.readings?.[k]} maxLength={180}/></label>)}</div>
              <Button type="submit" className="secondary">Lưu kiểm đếm</Button>
            </form>}
          {["support", "manager"].includes(session.role) &&
            h.status !== "DELIVERED" && (
              <label>
                Phụ trách bàn giao{" "}
                <select
                  value={h.assignee || ""}
                  onChange={(e) =>
                    void run({
                      type: "handover",
                      action: "assign",
                      id: h.id,
                      assignee: e.target.value,
                    }).catch((e) => notify(e.message))
                  }
                >
                  <option value="" disabled>
                    Chọn nhân viên
                  </option>
                  {data.employees
                    .filter((e) => e.active && e.role === "support")
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
          <div className="installment-list" style={{ marginTop: 12 }}>
            {h.snags.map((s) => (
              <div key={s.id} className="installment-item">
                <div>
                  <strong>
                    {s.room} · Mức độ:{" "}
                    {SEVERITY_LABELS[s.severity] ?? s.severity}
                  </strong>
                  <small>{s.note}</small>
                  <small>{dateTime(s.reportedAt)} · {owner}</small>
                  {s.resolvedAt && <small>Khắc phục gần nhất · {dateTime(s.resolvedAt)}</small>}
                  {s.acceptedAt && <small>Đã nghiệm thu · {dateTime(s.acceptedAt)}</small>}
                  {session.role==="buyer" && s.status==="RESOLVED" && h.status!=="DELIVERED" && <>
                    {!s.acceptedAt && <Button type="button" onClick={()=>void run({type:"handover",id:h.id,snagId:s.id,revision:version,action:"accept-snag"}).catch(e=>notify(e.message))}>Xác nhận đã sửa</Button>}
                    <form onSubmit={e=>{
                      e.preventDefault();
                      const note=String(new FormData(e.currentTarget).get("reason"));
                      void run({type:"handover",id:h.id,snagId:s.id,revision:version,action:"reopen-snag",note}).catch(e=>notify(e.message));
                    }}><input aria-label={"Lý do mở lại "+s.room} required name="reason" placeholder="Lý do mở lại"/><Button type="submit" className="secondary">Yêu cầu sửa lại</Button></form>
                  </>}
                </div>
                <div className="actions">
                  <Badge>
                    {s.status === "RESOLVED" ? "Đã khắc phục" : "Đang mở"}
                  </Badge>
                  {(session?.role === "support" ||
                    session?.role === "manager") &&
                    s.status === "OPEN" && (
                      <Button
                        className="secondary"
                        onClick={() => {
                          void run({
                            type: "handover",
                            id: h.id,
                            action: "resolve-snag",revision:version,
                            snagId: s.id,
                          }).catch((e) =>
                            notify(
                              e instanceof Error ? e.message : "Lỗi xử lý.",
                            ),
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
          {h.status !== "DELIVERED" &&
            ["buyer", "support", "manager"].includes(session.role) && (
              <form
                className="actions"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const fd = new FormData(form);
                  void run({
                    type: "handover",
                    id: h.id,
                    action: "add-snag",
                    room: String(fd.get("room")),
                    note: String(fd.get("note")),
                    severity: fd.get("severity") as "HIGH" | "MEDIUM" | "LOW",
                  })
                    .then(() => form.reset())
                    .catch((e) => notify(e.message));
                }}
              >
                <input
                  required
                  name="room"
                  defaultValue="Phòng khách"
                  aria-label="Khu vực tồn tại"
                />
                <input
                  required
                  name="note"
                  placeholder="Mô tả hạng mục cần kiểm tra..."
                  aria-label="Mô tả tồn tại"
                />
                <select
                  name="severity"
                  aria-label="Mức độ"
                  defaultValue="MEDIUM"
                >
                  {Object.entries(SEVERITY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <Button type="submit" className="secondary">
                  Thêm tồn tại
                </Button>
              </form>
            )}
        </article>
      );})}
    </section>
  );
}

export function PrivacyDsrPanel({
  legalOnly = false,
}: {
  legalOnly?: boolean;
}) {
  const { data, session, run, notify } = useDemo();
  const [kind, setKind] = useState<PrivacyRequestKind>("ACCESS");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const requests = (data.privacyRequests ?? []).filter(
    (r) => session?.role !== "buyer" || r.buyerId === session.id,
  );
  if (
    !session ||
    (legalOnly
      ? session.role !== "legal"
      : !["buyer", "admin"].includes(session.role))
  )
    return null;

  return (
    <section
      className="panel"
      style={{ marginTop: 24 }}
      id="privacy"
      aria-label="Yêu cầu quyền dữ liệu cá nhân PDPL 91/2025"
    >
      <div className="panel-header">
        <div>
          <small className="eyebrow">PDPL 91/2025/QH15 · DSR QUEUE</small>
          <h2>Yêu cầu chủ thể dữ liệu</h2>
        </div>
        <Badge>{requests.length} yêu cầu</Badge>
      </div>
      {session.role === "buyer" && (
        <div className="actions" style={{ flexWrap: "wrap", marginBottom: 14 }}>
          <select
            aria-label="Loại yêu cầu PDPL"
            value={kind}
            onChange={(e) => setKind(e.target.value as PrivacyRequestKind)}
          >
            {(Object.keys(privacyKindNames) as PrivacyRequestKind[]).map(
              (k) => (
                <option key={k} value={k}>
                  {privacyKindNames[k]}
                </option>
              ),
            )}
          </select>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Lý do yêu cầu dữ liệu..."
            aria-label="Lý do yêu cầu PDPL"
          />
          <Button
            onClick={() => {
              if (!reason.trim()) return;
              void run({
                type: "privacy-request",
                action: "submit",
                kind,
                reason,
              })
                .then(() => setReason(""))
                .catch((e) =>
                  notify(e instanceof Error ? e.message : "Lỗi gửi yêu cầu."),
                );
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
                <strong>
                  {privacyKindNames[r.kind]} · {r.id}
                </strong>
                <small>
                  {r.reason} · {dateTime(r.createdAt)}
                </small>
                {r.resolutionNote && (
                  <small>
                    Kết quả: {r.resolutionNote} ·{" "}
                    {data.employees.find((e) => e.id === r.reviewerId)?.name ??
                      r.reviewerId}{" "}
                    · {dateTime(r.updatedAt)}
                  </small>
                )}
              </div>
              <div className="actions">
                <Badge>{privacyStatusNames[r.status]}</Badge>
                {["admin", "legal"].includes(session.role) &&
                  r.status === "OPEN" && (
                    <>
                      <input
                        value={notes[r.id] ?? ""}
                        onChange={(e) =>
                          setNotes({ ...notes, [r.id]: e.target.value })
                        }
                        aria-label={"Ghi chú giải quyết PDPL " + r.id}
                        style={{ maxWidth: 200 }}
                      />
                      {(
                        [
                          "FULFILLED",
                          "RETAINED_BY_LAW",
                        ] as PrivacyRequestStatus[]
                      ).map((st) => (
                        <Button
                          key={st}
                          disabled={!notes[r.id]?.trim()}
                          className="secondary"
                          onClick={() => {
                            void run({
                              type: "privacy-request",
                              id: r.id,
                              action: "resolve",
                              status: st,
                              resolutionNote: notes[r.id].trim(),
                            }).catch((e) =>
                              notify(
                                e instanceof Error ? e.message : "Lỗi xử lý.",
                              ),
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
