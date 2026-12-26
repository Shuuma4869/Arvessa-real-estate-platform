"use client";
import {effectiveNow} from "@/domain/clock";
import {mayHold,depositBlock} from "@/domain/operations";
import {council} from "@/lib/council";
import { propertyVisual } from "@/lib/visual-assets";
import { ArtImage } from "@/components/art-image";
import { PropertyPreview } from "@/components/property-preview";
import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useDemo } from "@/services/store";
import { useNow } from "@/lib/use-now";
import { discrepancy, repeated } from "@/domain/settlement";
import { balance, refunded } from "@/domain/payment-balance";
import { Scenario, Reservation, Payment } from "@/domain/types";
import { money, dateTime } from "@/domain/format";
import { remainingSeconds, expirableStatuses } from "@/domain/reservation";
import {
  Button,
  Field,
  Badge,
  Timeline,
  Action,
  Modal,
  Empty,
  LinkButton,
} from "@/components/ui";
export function Countdown({ expiresAt }: { expiresAt: number }) {
  const clock=useDemo(s=>s.data.demoClock);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(effectiveNow(clock));
    if(clock?.overrideAt!=null)return;
    const t = setInterval(() => setNow(effectiveNow(clock)), 1000);
    return () => clearInterval(t);
  }, [clock]);
  const seconds = remainingSeconds(expiresAt, now || expiresAt);
  return (
    <div className="countdown" aria-label="Thời gian giữ căn còn lại">
      {String(Math.floor(seconds / 60)).padStart(2, "0")}:
      {String(seconds % 60).padStart(2, "0")}
      {clock?.overrideAt!=null && <small> · Đồng hồ mô phỏng đang dừng</small>}
    </div>
  );
}
export default function ReservationWizard({
  propertyId,
}: {
  propertyId: string;
}) {
  const { data, session, run } = useDemo();
  const router = useRouter();
  const now = useNow();
  const [step, setStep] = useState(0),
    [accepted, setAccepted] = useState(false),
    [confirmed, setConfirmed] = useState(false),
    [scenario, setScenario] = useState<Scenario>("normal"),
    [buyerId, setBuyerId] = useState("buyer-demo"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState("");
  const key = useRef("");
  const p = data.properties.find((p) => p.id === propertyId),
    project = data.projects.find((x) => x.id === p?.projectId);
  if (!p || !project)
    return (
      <main id="main" className="error-page">
        <h1>Không tìm thấy căn.</h1>
        <LinkButton href="/discover">Chọn căn khác</LinkButton>
      </main>
    );
  const block = depositBlock(project,p.price,now);
  const r = data.reservations.find((x) => x.id === result);
  const request = async () => {
    if (busy) return;
    if (!session) {
      router.push(`/sign-in?next=/reserve/${propertyId}`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      key.current ||= crypto.randomUUID();
      const res = await run({
        type: "hold",
        propertyId,
        buyerId: session.role === "buyer" ? session.id : buyerId,
        price: p.price,
        accepted: accepted && confirmed,
        key: key.current,
        scenario,
      });
      setResult(res.id);
      setStep(4);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể giữ căn.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <main id="main" className="public-page container">
      <div className="page-heading">
        <p className="eyebrow">YOUR RESERVATION / DEMO ONLY</p>
        <h1>
          Một lựa chọn.
          <br />
          Từng bước rõ ràng.
        </h1>
        <p>
          Yêu cầu giữ căn không phải đặt cọc. Không có giao dịch tiền thật trong
          trải nghiệm này.
        </p>
      </div>
      <div className="detail-grid">
        <section className="panel">
          <div className="wizard-steps">
            {[
              "Điều kiện",
              "Xem lại căn",
              "Điều khoản",
              "Thông tin",
              "Kết quả",
            ].map((label, i) => (
              <span key={label} className={i <= step ? "active" : ""}>
                {i + 1}. {label}
              </span>
            ))}
          </div>
          {step === 0 && (
            <>
              <h2>Kiểm tra điều kiện demo</h2>
              <p>
                {mayHold(project)
                  ? block ? "Có thể giữ căn, chưa thể thu cọc. "+block : "Dự án được cấu hình cho phép giữ căn và đặt cọc mô phỏng."
                  : "Dự án chưa mở giữ căn/đặt cọc demo."}
              </p>
              <div className="info-box">
                <ShieldCheck size={22} />
                <p>
                  Điều kiện pháp lý thực tế chưa được xác minh. Hệ thống chỉ
                  trình diễn giao diện và quy trình.
                </p>
              </div>
              <p>
                Thời hạn: {project.policy.holdMinutes} phút · Số tiền mô phỏng:{" "}
                {money(project.policy.amount)}
              </p>
              {block && (
                <LinkButton href={`/appointments?property=${p.id}`}>
                  Đặt lịch tư vấn
                </LinkButton>
              )}
            </>
          )}
          {step === 1 && (
            <>
              <h2>Xem lại lựa chọn</h2>
              <ArtImage
                src={propertyVisual(p)}
                projectId={p.projectId}
                alt={`Minh họa ${project.name}`}
                width="800"
                height="500"
              />
              <div className="spec-grid">
                <div>
                  <small>Mã căn</small>
                  {p.id}
                </div>
                <div>
                  <small>Diện tích</small>
                  {p.area} m²
                </div>
                <div>
                  <small>Giá demo</small>
                  {money(p.price)}
                </div>
              </div>
              <Badge>{p.availability}</Badge>
              <p className="fine-print">
                Trạng thái được kiểm tra lại khi gửi yêu cầu; bước này không
                khóa căn.
              </p>
            </>
          )}
          {step === 2 && (
            <>
              <h2>Điều khoản theo dự án</h2>
              <p>{project.policy.terms}</p>
              <p>
                Đơn vị nhận trong demo: {data.cms.company}. Không có tài khoản
                ngân hàng hoặc QR nhận tiền thật.
              </p>
              <p>
                Yêu cầu gia hạn, hủy sau đặt cọc và hoàn tiền cần đi qua đúng
                bước phê duyệt. Khi chờ đối soát, căn không được tự động mở lại.
              </p>
              <Link className="underlined-link" href="/deposit-policy">
                Đọc chính sách mô phỏng
              </Link>
              <hr />
              <label>
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                />
                Tôi đã đọc điều khoản demo và hiểu đây không phải giao dịch
                thật.
              </label>
            </>
          )}
          {step === 3 && (
            <>
              <h2>Xác nhận thông tin</h2>
              {!session ? (
                <div className="info-box">
                  <p>Đăng nhập demo để gắn yêu cầu vào hồ sơ khách hàng.</p>
                  <LinkButton href={`/sign-in?next=/reserve/${p.id}`}>
                    Đăng nhập demo
                  </LinkButton>
                </div>
              ) : (
                <>
                  <p>Người thực hiện: {session.name}</p>
                  {session.role !== "buyer" && (
                    <Field label="Khách hàng">
                      <select
                        value={buyerId}
                        onChange={(e) => setBuyerId(e.target.value)}
                      >
                        {data.customers.map((c) => (
                          <option value={c.id} key={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                  <label>
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                    />
                    Tôi xác nhận hồ sơ demo và yêu cầu giữ căn {p.id}.
                  </label>
                  <details style={{ marginTop: 24 }}>
                    <summary className="fine-print">Kịch bản mô phỏng</summary>
                    <Field label="Tình huống khi gửi">
                      <select
                        value={scenario}
                        onChange={(e) => {
                          setScenario(e.target.value as Scenario);
                          key.current = "";
                        }}
                      >
                        <option value="normal">Thông thường</option>
                        <option value="conflict">Xung đột giữ căn</option>
                        <option value="expired">Hết hạn sau 5 giây</option>
                        <option value="price-change">Giá thay đổi</option>
                        <option value="offline">Mất kết nối</option>
                      </select>
                    </Field>
                  </details>
                </>
              )}
            </>
          )}
          {step === 4 && r && <ReservationCard reservation={r} />}{" "}
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          {step < 4 && (
            <div className="form-actions">
              <Button
                className="secondary"
                disabled={step === 0 || busy}
                onClick={() => setStep(step - 1)}
              >
                Quay lại
              </Button>
              {step < 3 ? (
                <Button
                  disabled={
                    !mayHold(project) || (step === 2 && !accepted)
                  }
                  onClick={() => setStep(step + 1)}
                >
                  Tiếp tục
                </Button>
              ) : (
                <Button
                  disabled={busy || !confirmed || !session}
                  onClick={() => void request()}
                >
                  {busy ? "Đang kiểm tra…" : "Gửi yêu cầu giữ căn demo"}
                </Button>
              )}
            </div>
          )}
        </section>
        <aside className="detail-summary">
          <p className="eyebrow">YOUR SELECTION</p>
          <h2>{p.name}</h2>
          <p>
            {project.name} · Tháp {p.tower}
          </p>
          <strong className="price">{money(p.price)}</strong>
          <Badge>{p.availability}</Badge>
          <hr />
          <p>
            Giá và tình trạng dùng chung với giỏ hàng và CRM. Quyền giữ căn thực
            tế cần được đảm bảo bởi backend khi tích hợp sau này.
          </p>
          <Link className="underlined-link" href={`/properties/${p.id}`}>
            Xem lại căn
          </Link>
        </aside>
      </div>
    </main>
  );
}
export function ReservationCard({
  reservation: r,
}: {
  reservation: Reservation;
}) {
  const { data, session, run } = useDemo();
  const [pay, setPay] = useState(false),
    [method, setMethod] = useState("Chuyển khoản mô phỏng"),
    [accepted, setAccepted] = useState(false),
    [outcome, setOutcome] = useState<"success" | "failed" | "pending">(
      "success",
    );
  const key = useRef("");
  const allowed = ["TEMPORARILY_HELD", "PAYMENT_FAILED"].includes(r.status);
  const property = data.properties.find((p) => p.id === r.propertyId);
  const project=data.projects.find(p=>p.id===property?.projectId);
  const now=useNow();
  const block=project?depositBlock(project,r.price,now):"Chưa xác định dự án";
  const canCancel =
    ["TEMPORARILY_HELD", "EXTENSION_REQUESTED", "PAYMENT_FAILED"].includes(
      r.status,
    ) &&
    ["buyer", "sales", "leader", "manager", "admin", "platform"].includes(
      session?.role || "",
    );
  return (
    <article className="reservation-card">
      <header>
        <div>
          <h3>Căn {r.propertyId}</h3>
          <small>{r.id}</small>
        </div>
        <Badge>{r.status}</Badge>
      </header>
      {property && <PropertyPreview property={property} />}
      <dl className="stat-list">
        <div>
          <dt>Giá tại thời điểm yêu cầu</dt>
          <dd>{money(r.price)}</dd>
        </div>
        <div>
          <dt>Đặt cọc demo</dt>
          <dd>{money(r.amount)}</dd>
        </div>
      </dl>
      {expirableStatuses.includes(r.status) && (
        <>
          <small>Thời gian giữ căn còn lại</small>
          <Countdown expiresAt={r.expiresAt} />
        </>
      )}
      {r.status === "PAYMENT_VERIFICATION" && (
        <div className="info-box">
          Chưa xác nhận thanh toán. Hồ sơ chờ tài chính đối soát; căn chưa được
          mở lại.
        </div>
      )}
      {r.status === "HOLD_CONFLICT" && (
        <p>
          Không tạo giữ căn hợp lệ. Hãy chọn căn khác hoặc kiểm tra lại giỏ
          hàng.
        </p>
      )}
      <div className="actions">
        {allowed && block && <p role="status">Chưa thể thu cọc · {block} <Link href={"/appointments?property="+r.propertyId}>Đặt lịch tư vấn</Link></p>}
        {session?.role === "buyer" && allowed && !block && (
          <Button
            onClick={() => {
              key.current = crypto.randomUUID();
              setPay(true);
            }}
          >
            Tiếp tục thanh toán demo
          </Button>
        )}
        {allowed && canCancel && (
          <Action
            label="Yêu cầu gia hạn"
            action={() =>
              run({ type: "reservation", id: r.id, action: "extend" })
            }
          />
        )}{" "}
        {canCancel && (
          <Action
            label="Hủy giữ căn"
            confirm
            action={() =>
              run({ type: "reservation", id: r.id, action: "cancel" })
            }
          />
        )}{" "}
        {["HOLD_EXPIRED", "HOLD_CANCELLED", "HOLD_CONFLICT"].includes(
          r.status,
        ) && (
          <LinkButton href="/discover" secondary>
            Chọn lại căn
          </LinkButton>
        )}
        {r.status === "DEPOSIT_CONFIRMED" &&
          (council ? ["legal"] : ["legal", "manager", "admin", "platform"]).includes(
            session?.role || "",
          ) && (
            <Action
              label="Tạo dự thảo hợp đồng"
              action={() =>
                run({ type: "contract", id: r.id, action: "draft" })
              }
            />
          )}
      </div>
      <details style={{ marginTop: 20 }}>
        <summary className="fine-print">Lịch sử & trạng thái</summary>
        <Timeline events={r.history} />
      </details>
      {allowed && (
        <details className="fine-print">
          <summary>Công cụ kiểm tra demo</summary>
          <Action
            label="Mô phỏng hết hạn"
            action={() =>
              run({ type: "reservation", id: r.id, action: "expire" })
            }
          />
        </details>
      )}
      {pay && !block && (
        <Modal title="Đặt cọc mô phỏng" onClose={() => setPay(false)}>
          <div className="info-box">
            DEMO ONLY · Không nhập thông tin thẻ, không chuyển khoản thật.
          </div>
          <dl className="stat-list">
            <div>
              <dt>Căn</dt>
              <dd>{r.propertyId}</dd>
            </div>
            <div>
              <dt>Số tiền demo</dt>
              <dd>{money(r.amount)}</dd>
            </div>
          </dl>
          <p>
            {
              data.projects.find(
                (p) =>
                  p.id ===
                  data.properties.find((x) => x.id === r.propertyId)?.projectId,
              )?.policy.terms
            }
          </p>
          <div className="form-stack">
            <Field label="Phương thức mô phỏng">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option>Chuyển khoản mô phỏng</option>
                <option>Thẻ mô phỏng</option>
              </select>
            </Field>
            <Field label="Kết quả mô phỏng">
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as typeof outcome)}
              >
                <option value="success">Xác nhận thành công demo</option>
                <option value="failed">Xử lý thất bại</option>
                <option value="pending">
                  Chưa biết kết quả / chờ đối soát
                </option>
              </select>
            </Field>
            <label>
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              Tôi hiểu và đồng ý điều khoản thanh toán mô phỏng.
            </label>
            <Action
              label="Gửi thanh toán demo"
              disabled={!accepted}
              className=""
              action={async () => {
                await run({
                  type: "pay",
                  id: r.id,
                  key: key.current,
                  method,
                  accepted,
                  result: outcome,
                });
                setPay(false);
              }}
            />
          </div>
        </Modal>
      )}
    </article>
  );
}
export function ReservationList({record}:{record?:string}) {
  const { data, session } = useDemo();
  const rows = data.reservations.filter(
    (r) => session?.role !== "buyer" || (r.buyerId === session.id&&(!record||r.id===record)),
  );
  return (
    <>
      {rows.length ? (
        rows.map((r) => <ReservationCard key={r.id} reservation={r} />)
      ) : (
        <Empty title="Chưa có yêu cầu giữ căn">
          <LinkButton href="/discover">Khám phá giỏ hàng</LinkButton>
        </Empty>
      )}
    </>
  );
}
import {paymentPoolSummary} from "@/domain/receivables";
function RefundPanel({payment: p}: {payment: Payment}) {
  const {data, session, run} = useDemo();
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState(String(paymentPoolSummary(p,data.ledger).availablePool));
  const order = p.refundOrder;
  const r = data.reservations.find(row => row.id === p.reservationId);
  const pool=paymentPoolSummary(p,data.ledger);
  const request = pool.availablePool>0 && p.status === "CONFIRMED" && r && r.status !== "CONTRACT_COMPLETED" &&
    (session?.role === "buyer" || session?.role === "finance");
  const settle = p.status === "REFUND_APPROVED" && session?.role === "finance";
  const valid = Number.isSafeInteger(Number(amount)) && Number(amount)>0 && Number(amount)<=pool.availablePool;
  if (p.status!=="CONFIRMED" && !order && !request && !settle && !p.refundLedger?.length) return null;
  return <div style={{marginBlock:16}}>
    <p>Đã hoàn {money(refunded(p))} · Còn lại {money(balance(p))}</p>
    <p>Đã phân bổ {money(pool.allocatedTotal)} · Cam kết hoàn {money(pool.refundCommitted)} · Quỹ khả dụng {money(pool.availablePool)}{r?.status==="CONTRACT_COMPLETED"?" · Đã ký, khóa hoàn. Liên hệ Tài chính nếu cần rà soát phân bổ.":""}</p>
    {order && <p>Đề nghị hoàn {money(order.amount)} · {order.approvalId}</p>}
    {(request || (settle && order)) && <details>
      <summary>{request ? "Yêu cầu hoàn demo" : "Ghi nhận kết quả hoàn demo"}</summary>
      {request && r.status === "DEPOSIT_CONFIRMED" && (
        <Field label="Số tiền đề nghị hoàn (VND)">
          <input type="number" min={1} max={pool.availablePool} step={1} value={amount}
            onChange={event => setAmount(event.target.value)}/>
        </Field>
      )}
      <Field label={request ? "Lý do hoàn" : "Lý do nếu hoàn thất bại"}>
        <input value={reason} onChange={event => setReason(event.target.value)}/>
      </Field>
      <div className="actions">
      {request && <Action label="Gửi đề nghị hoàn" confirm disabled={!valid || !reason.trim()}
        action={()=>run({type:"refund",id:p.id,reason,amount:Number(amount),expectedBalance:balance(p)})}/>}
      {settle && order && <>
        <Action confirm label="Xác nhận đã hoàn mô phỏng"
          action={()=>run({type:"settle",id:p.id,approvalId:order.approvalId,key:"settled-"+order.approvalId})}/>
        <Action confirm label="Ghi nhận hoàn thất bại" disabled={!reason.trim()}
          action={()=>run({type:"settle",id:p.id,approvalId:order.approvalId,key:"failed-"+order.approvalId,failure:reason})}/>
      </>}
      </div>
    </details>}
    {settle && !order && <p>Thiếu mã duyệt hoàn. Cần kiểm tra lại hồ sơ cũ.</p>}
  </div>;
}

export function PaymentList({record}:{record?:string}) {
  const { data, session, run } = useDemo();
  const now = useNow();
  const late = (p: Payment) => data.reservations.some(r => r.id === p.reservationId && r.expiresAt <= now);
  const [receipt, setReceipt] = useState(""),
    [reason, setReason] = useState("Tôi muốn thay đổi lựa chọn."),
    [adjustment, setAdjustment] = useState(""),
    [adjustAmount, setAdjustAmount] = useState(0),
    [adjustReason, setAdjustReason] = useState("");
  const desk = council && session?.role==="finance";
  const queue = useSearchParams().get("refund");
  const [filter,setFilter]=useState(queue==="approved"?"Đã duyệt, chờ chi":queue==="requested"?"Đề nghị chờ duyệt":"Tất cả");
  const [query,setQuery]=useState("");
  const rows = data.payments.filter(
    (p) =>
      session?.role !== "buyer" ||
      (!record||p.reservationId===record)&&data.reservations.find((r) => r.id === p.reservationId)?.buyerId ===
        session.id,
  );
  const selected = rows.find((p) => p.id === receipt);
  const visible = desk ? rows.filter(p=>{
    if(![p.incomingRef,p.id,p.reservationId].some(id=>id?.toLowerCase().includes(query.trim().toLowerCase())))return false;
    if(filter==="Tất cả")return true;
    if(filter==="Đề nghị chờ duyệt")return p.status==="REFUND_REQUESTED";
    if(filter==="Đã duyệt, chờ chi")return p.status==="REFUND_APPROVED";
    if(filter==="Trùng mã")return repeated(p,rows);
    return p.status==="VERIFICATION" && (filter==="Quá hạn"?late(p):filter==="Chờ xác minh"||filter===discrepancy(p));
  }) : rows;
  const blocked=(p:Payment)=>late(p)||repeated(p,rows)||!p.incomingRef||discrepancy(p)!=="Khớp";
  return (
    <>
      {desk && <section className="ledger-tools" aria-label="Bộ lọc đối soát">
        <Field label="Tham chiếu hoặc mã hồ sơ"><input type="search" value={query} onChange={e=>setQuery(e.target.value)} /></Field>
        <Field label="Đối soát"><select value={filter} onChange={e=>setFilter(e.target.value)}>
          {["Tất cả","Đề nghị chờ duyệt","Đã duyệt, chờ chi","Chờ xác minh","Thiếu","Thừa","Chưa báo","Khớp","Quá hạn","Trùng mã"].map(v=><option key={v}>{v}</option>)}
        </select></Field>
        <span role="status">{visible.length} / {rows.length} giao dịch</span>
        {(query||filter!=="Tất cả")&&<Button className="secondary" onClick={()=>{setFilter("Tất cả");setQuery("")}}>Xóa bộ lọc</Button>}
      </section>}
      {visible.length ? (
        visible.map((p) => (
          <article className="reservation-card" key={p.id}>
            <header>
              <h3>{money(p.amount)}</h3>
              <Badge>{p.status}</Badge>
            </header>
            <p className="fine-print">
              <span title={p.id}>
                {p.id.length > 12 ? `GD-${p.id.slice(-6)}` : p.id}
              </span>{" "}
              · Căn{" "}
              {
                data.reservations.find((r) => r.id === p.reservationId)
                  ?.propertyId
              }{" "}
              · {dateTime(p.createdAt)}
            </p>
            {desk && p.status==="VERIFICATION" && <table className="ledger">
              <caption>{p.incomingRef || "Thiếu mã tham chiếu"} · {p.reservationId}</caption>
              <tbody>
              <tr><th scope="row">Cần nhận</th><td>{money(p.amount)}</td></tr>
              <tr><th scope="row">Báo về</th><td>{p.reportedAmount===undefined?"Chưa xác minh":money(p.reportedAmount)}</td></tr>
              <tr><th scope="row">{discrepancy(p)}</th><td>{p.reportedAmount===undefined?"—":money(Math.abs(p.reportedAmount-p.amount))}</td></tr>
              </tbody>
            </table>}
            <div className="actions">
              <Button className="secondary" onClick={() => setReceipt(p.id)}>
                Xem biên nhận demo
              </Button>
              {p.status === "CONFIRMED" && !refunded(p) &&
                (council?["finance"]:["finance", "manager", "admin", "platform"]).includes(
                  session?.role || "",
                ) &&
                data.reservations.find((r) => r.id === p.reservationId)
                  ?.status === "DEPOSIT_CONFIRMED" && (
                  <Button
                    className="secondary"
                    onClick={() => {
                      setAdjustment(p.id);
                      setAdjustAmount(p.amount);
                      setAdjustReason("");
                    }}
                  >
                    Đề nghị điều chỉnh cọc
                  </Button>
                )}
              {p.status === "VERIFICATION" &&
                (council?["finance"]:["finance", "manager", "admin", "platform"]).includes(
                  session?.role || "",
                ) && (
                  <>
                    {desk && repeated(p,rows) && <p role="alert">Trùng mã. Đối chiếu các giao dịch cùng tham chiếu trước khi ghi nhận.</p>}
                    {desk && blocked(p) && <p role="status">Chưa thể xác nhận. Kiểm tra mã, thời hạn và số tiền báo về.</p>}
                    {council && late(p) && <p role="status">Ngoại lệ · Đã quá hạn giữ căn. Kiểm tra giao dịch với người phụ trách trước khi xử lý.</p>}
                    {council && p.reportedAmount !== undefined && (
                      <p role="status">Báo về {money(p.reportedAmount)} · Chênh lệch {money(Math.abs(p.amount - p.reportedAmount))}. Kiểm tra trước khi ghi nhận.</p>
                    )}
                    <Action
                      disabled={council && blocked(p)}
                      label="Đối soát: xác nhận"
                      confirm
                      action={() =>
                        run({ type: "reconcile", id: p.id, confirmed: true })
                      }
                    />
                    <Action
                      label="Đối soát: thất bại"
                      confirm
                      action={() =>
                        run({ type: "reconcile", id: p.id, confirmed: false })
                      }
                    />
                  </>
                )}
              {!council && p.status === "CONFIRMED" && (
                <Action
                  label="Yêu cầu hoàn demo"
                  confirm
                  action={() => run({ type: "refund", id: p.id, reason })}
                />
              )}
            </div>
            {council && <RefundPanel key={p.id+p.status+balance(p)} payment={p}/>}
            <details style={{ marginTop: 20 }}>
              <summary className="fine-print">Lịch sử giao dịch</summary>
              <Timeline events={p.history} />
            </details>
          </article>
        ))
      ) : (
        rows.length ? <Empty title="Không có giao dịch phù hợp">Xóa bộ lọc để xem lại toàn bộ sổ.</Empty> :
        <Empty title="Chưa có giao dịch mô phỏng">
          Sau khi giữ căn, tiếp tục bước đặt cọc để thấy tiến trình ở đây.
        </Empty>
      )}
      {adjustment && (
        <Modal
          title="Đề nghị điều chỉnh cọc demo"
          onClose={() => setAdjustment("")}
        >
          <p>
            Chỉ cập nhật số liệu mô phỏng sau khi phê duyệt. Không tạo hoặc hoàn
            tiền thật.
          </p>
          <Field label="Số tiền cọc đề nghị (VND)">
            <input
              type="number"
              min="1"
              value={adjustAmount}
              onChange={(e) => setAdjustAmount(Number(e.target.value))}
            />
          </Field>
          <Field label="Lý do điều chỉnh">
            <textarea
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
            />
          </Field>
          <Action
            label="Gửi đề nghị điều chỉnh"
            action={async () => {
              await run({
                type: "adjustment",
                id: adjustment,
                amount: adjustAmount,
                reason: adjustReason,
              });
              setAdjustment("");
            }}
          />
        </Modal>
      )}
      {selected && (
        <Modal title="Biên nhận mô phỏng" onClose={() => setReceipt("")}>
          <div className="document-preview">
            <ArtImage
              src="/brand/arvessa-primary.svg"
              alt="ARVESSA"
              width="200"
              height="40"
            />
            <h2>Biên nhận DEMO</h2>
            <p>{selected.id}</p>
            <p>Số tiền: {money(selected.amount)}</p>
            {council && refunded(selected)>0 && <p>Đã hoàn {money(refunded(selected))} · Còn lại {money(balance(selected))}</p>}
            <p>Phương thức: {selected.method}</p>
            <Badge>{selected.status}</Badge>
            <p>
              Đây không phải chứng từ kế toán hoặc bằng chứng chuyển tiền thật.
              “Đã gửi” và “đã xác nhận” là hai trạng thái khác nhau.
            </p>
          </div>
          {!council && <Field label="Lý do hoàn (nếu cần)">
            <input value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>}
        </Modal>
      )}
    </>
  );
}
