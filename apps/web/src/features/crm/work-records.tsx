"use client";
import {council} from "@/lib/council";
import {mayEmail} from "@/domain/council";
import { ArtImage } from "@/components/art-image";
import { deadline, overdue, visibleTickets } from "@/domain/support";
import { appointmentInScope } from "@/domain/appointments";
import { useNow } from "@/lib/use-now";
import {useSearchParams} from "next/navigation";
import { useState } from "react";
import { contractCode } from "@/domain/format";
import { useDemo } from "@/services/store";
import { Appointment, Task, Ticket, Campaign, Contract } from "@/domain/types";
import { canWrite } from "@/domain/permissions";
import { money, dateTime } from "@/domain/format";
import {
  Button,
  DataTable,
  Badge,
  Modal,
  Action,
  Field,
  Timeline,
} from "@/components/ui";
import { ContractChanges } from "./contract-changes";
import { EntityForm } from "@/components/entity-form";
export function Appointments() {
  const now = useNow();
  const { data, session } = useDemo();
  const [edit, setEdit] = useState<Appointment | null | undefined>(),
    [calendar, setCalendar] = useState(false);
  const visitId=useSearchParams().get("visit");
  const scoped = data.appointments.filter(a => appointmentInScope(a, session));
  const rows=visitId?scoped.filter(a=>a.id===visitId):scoped;
  const writable = !!session && canWrite(session.role, "appointments");
  const focus = council && visitId ? rows[0] : undefined;
  const buyer = session?.role === "buyer";
  const open = focus && ["Chờ xác nhận", "Đã xác nhận"].includes(focus.status);
  return (
    <>
      <div className="results-toolbar">
        {visitId&&<Button className="secondary" onClick={()=>history.replaceState(null,"",location.pathname)}>Xem tất cả lịch</Button>}
        {visitId&&!rows.length&&<p role="status">Không tìm thấy lịch trong phạm vi của bạn.</p>}
        <Button className="secondary" onClick={() => setCalendar(!calendar)}>
          {calendar ? "Danh sách lịch hẹn" : "Xem theo lịch"}
        </Button>
        {writable && !focus && (
          <Button onClick={() => setEdit(null)}>Đặt lịch tham quan</Button>
        )}
      </div>
      {calendar && (
        <div className="calendar-strip">
          {Array.from({ length: 7 }, (_, i) => {
            const d = new Date(now + 7*3600000 + i * 86400000).toISOString().slice(0, 10);
            return (
              <div className="calendar-day" key={d}>
                <strong>{d.slice(5)}</strong>
                {rows
                  .filter((a) => a.date.startsWith(d))
                  .map((a) => (
                    <button
                      key={a.id}
                      className="text-button"
                      onClick={() => setEdit(a)}
                    >
                      <p>
                        {a.date.slice(11,16)} · {a.propertyId}
                        <br />
                        {a.status}
                      </p>
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      )}
      {focus && visitId && <section className="casebook visit-focus" aria-label="Hồ sơ lịch hẹn">
      <header><small>LỊCH XEM · {visitId}</small><Badge>{focus.status}</Badge></header>
      <h2>{focus.propertyId} · {dateTime(focus.date)}</h2>
      <p>Giờ Việt Nam · Phụ trách {data.employees.find(e=>e.id===focus.staff)?.name ?? "Chưa phân công"}</p>
      {open && <p>{focus.status==="Chờ xác nhận"
        ? buyer ? "Nhân viên phụ trách sẽ xác nhận giờ xem." : "Kiểm tra giờ và căn trước khi xác nhận với khách."
        : buyer ? "Đổi giờ sẽ đưa lịch về trạng thái chờ xác nhận." : "Ghi nhận khi khách đến xem căn."}</p>}
      {writable && open && <Button onClick={()=>setEdit(focus)}>{buyer?"Đổi giờ hoặc hủy lịch":focus.status==="Chờ xác nhận"?"Xem và xác nhận lịch":"Ghi nhận lượt xem"}</Button>}
      <details open><summary>Nhật ký lịch hẹn</summary>
      <p>{data.visitSources?.[visitId]?"Nguồn 360° · "+data.visitSources[visitId]:"Lịch trực tiếp hoặc dữ liệu cũ"}</p>
      {data.visits?.[visitId]?.map(v=><p key={v.version}>v{v.version} · {dateTime(v.at)} · {v.propertyId} · {v.status} · {dateTime(v.date)} · {data.employees.find(e=>e.id===v.staff)?.name}</p>)}
      </details></section>}
      <DataTable
        rows={rows}
        searchText={(a) =>
          `${a.id} ${a.propertyId} ${data.customers.find((c) => c.id === a.customerId)?.name} ${a.status}`
        }
        onSelect={writable ? setEdit : undefined}
        columns={[
          {
            key: "customer",
            label: "Khách hàng",
            render: (a) =>
              data.customers.find((c) => c.id === a.customerId)?.name,
          },
          {
            key: "property",
            label: "Căn tham quan",
            render: (a) => {
              const p=data.properties.find(p=>p.id===a.propertyId);
              return <><strong>{a.propertyId}</strong><br/><small>{data.projects.find(item=>item.id===p?.projectId)?.name} · {a.id}</small></>
            },
          },
          { key: "date", label: "Lịch hẹn", numberValue:a=>Date.parse(a.date), render: (a) => <time dateTime={a.date}>{dateTime(a.date)} · UTC+7</time> },
          {
            key: "staff",
            label: "Phụ trách",
            render: (a) => data.employees.find((e) => e.id === a.staff)?.name,
          },
          {
            key: "status",
            label: "Trạng thái",
            render: (a) => <Badge>{a.status}</Badge>,
          },
          {
            key: "feedback",
            label: "Phản hồi",
            render: (a) => <>{a.guests && <small>{a.guests} khách · {a.assistance || "Không yêu cầu hỗ trợ"}</small>}{a.feedback || "Chưa có"}</>,
          },
        ]}
      />
      <p className="fine-print">
        {council && buyer ? "Mở hồ sơ để xem, đổi giờ hoặc hủy lịch đang mở." :
        "Mở hồ sơ để xác nhận, đổi lịch, hủy, check-in demo và ghi phản hồi. Hệ thống kiểm tra trùng giờ với khách hàng hoặc nhân viên."}
      </p>
      {edit !== undefined && (
        <EntityForm
          entity="appointments"
          title={edit ? "Cập nhật lịch hẹn" : "Đặt lịch tham quan"}
          record={edit || undefined}
          defaults={{
            staff: "staff-sales",
            propertyId: "A0302",
            customerId: "buyer-demo",
          }}
          onClose={() => setEdit(undefined)}
        />
      )}
    </>
  );
}
export function Tasks() {
  const now = useNow();
  const { data, session, run } = useDemo();
  const [edit, setEdit] = useState<Task | null | undefined>(),
    [team, setTeam] = useState(false),
    [calendar, setCalendar] = useState(false);
  const rows = data.tasks.filter((t) =>
    t.assignee===session?.id||(team&&!!session&&(["admin","manager"].includes(session.role)||(session.role!=="sales"&&data.employees.some(e=>e.id===t.assignee&&e.team===data.employees.find(a=>a.id===session.id)?.team)))) ,
  );
  return (
    <>
      <div className="results-toolbar">
        <div className="actions">
          {session?.role!=="sales"&&<Button className="secondary" onClick={() => setTeam(!team)}>
            {team ? "Công việc của tôi" : "Công việc nhóm"}
          </Button>}
        <Button className="secondary" onClick={() => setCalendar(!calendar)}>
            {calendar ? "Danh sách" : "Lịch hạn xử lý"}
          </Button>
        </div>
        {session && canWrite(session.role, "tasks") && (
          <Button onClick={() => setEdit(null)}>Tạo công việc</Button>
        )}
      </div>
      {calendar && (
        <div className="calendar-strip">
          {Array.from({ length: 7 }, (_, i) => {
            const day = new Date(now + i * 86400000).toISOString().slice(0, 10);
            return (
              <div className="calendar-day" key={day}>
                <strong>{day}</strong>
                {rows
                  .filter((t) => t.dueDate === day)
                  .map((t) => (
                    <p key={t.id}>{t.title}</p>
                  ))}
              </div>
            );
          })}
        </div>
      )}
      <DataTable
        rows={rows}
        searchText={(t) => `${t.title} ${t.status}`}
        onSelect={(t) => setEdit(t)}
        columns={[
          {
            key: "title",
            label: "Công việc",
            render: (t) => (
              <>
                <strong>{t.title}</strong>
                <small>
                  {t.customerId} · {t.propertyId}
                </small>
              </>
            ),
          },
          {
            key: "owner",
            label: "Phụ trách",
            render: (t) =>
              data.employees.find((e) => e.id === t.assignee)?.name,
          },
          {
            key: "due",
            label: "Hạn xử lý",
            render: (t) => (
              <>
                {t.dueDate}
                {new Date(t.dueDate).getTime() < now &&
                  t.status !== "Hoàn thành" && (
                    <small className="error-text">Quá hạn</small>
                  )}
              </>
            ),
          },
          {
            key: "priority",
            label: "Ưu tiên",
            render: (t) => <Badge>{t.priority}</Badge>,
          },
          {
            key: "status",
            label: "Trạng thái",
            render: (t) => <Badge>{t.status}</Badge>,
          },
          {
            key: "delete",
            label: "Thao tác",
            render: (t) =>
              session && canWrite(session.role, "tasks") ? (
                <Action
                  label="Xóa"
                  confirm
                  action={() =>
                    run({ type: "delete", entity: "tasks", id: t.id })
                  }
                />
              ) : (
                <small>Chỉ đọc</small>
              ),
          },
        ]}
      />
      {edit !== undefined && (
        <EntityForm
          entity="tasks"
          title={edit ? "Chỉnh sửa công việc" : "Tạo công việc"}
          record={edit || undefined}
          onClose={() => setEdit(undefined)}
        />
      )}
    </>
  );
}
export function Support() {
  const now = useNow();
  const { data, session, run } = useDemo();
  const [edit, setEdit] = useState<Ticket | null | undefined>(),
    [selected, setSelected] = useState(""),
    [reply, setReply] = useState("");
  const [reason, setReason] = useState("");
  const rows = council ? visibleTickets(data.tickets, session) : data.tickets.filter(
    (t) => session?.role !== "buyer" || t.customerId === session.id,
  );
  const contractId=useSearchParams().get("handover");
  const linked=session?.role==="buyer" && data.contracts.find(c=>c.id===contractId && c.status==="Đã ký demo" && data.reservations.some(r=>r.id===c.reservationId && r.buyerId===session.id));
  const linkedLabel=linked ? "Căn "+data.reservations.find(r=>r.id===linked.reservationId)?.propertyId+" · "+contractCode(linked.id)+" · v"+linked.version : "";
  const [urgent,setUrgent]=useState(false);
  const t = rows.find((t) => t.id === selected);
  const internal = council && (session?.role === "support" || session?.role === "manager");
  async function triage(action: "note" | "escalate") {
    if (!t || !internal) return;
    const revision = t.revision ?? "1";
    await run({type:"triage", action, id:t.id, revision, reason, key:["triage",t.id,revision,action].join("/")});
    setReason("");
  }
  return (
    <>
      <div className="form-actions" style={{ marginTop: 0, marginBottom: 24 }}>
        {internal && <Button className="secondary" aria-pressed={urgent} onClick={()=>setUrgent(!urgent)}>{urgent?"Xem tất cả phiếu":"Quá hạn SLA · "+rows.filter(t=>overdue(t,now)).length}</Button>}
        {linked && <p>Hỗ trợ bàn giao · {linkedLabel}</p>}
        <Button onClick={() => setEdit(null)}>Tạo yêu cầu hỗ trợ</Button>
      </div>
      <DataTable
        rows={internal&&urgent?rows.filter(t=>overdue(t,now)):rows}
        searchText={(t) => `${t.title} ${t.status}`}
        onSelect={(t) => { setReason(""); setReply(""); setSelected(t.id); }}
        columns={[
          {
            key: "title",
            label: "Yêu cầu",
            render: (t) => <strong>{t.title}</strong>,
          },
          {
            key: "customer",
            label: "Khách hàng",
            render: (t) =>
              data.customers.find((c) => c.id === t.customerId)?.name,
          },
          {
            key: "status",
            label: "Trạng thái",
            render: (t) => <Badge>{t.status}</Badge>,
          },
          {
            key: "priority",
            label: "Ưu tiên",
            render: (t) => <Badge>{t.priority}</Badge>,
          },
          {
            key: "sla",
            label: "SLA demo",
            render: (t) => (
              <span>
                {t.status === "Đã giải quyết"
                  ? "Đã xử lý"
                  : council ? (overdue(t, now) ? "Quá hạn · " : "Đến hạn · ") + dateTime(deadline(t))
                  : now - t.createdAt > 86400000
                    ? "Cần chú ý"
                    : "Trong 24 giờ"}
              </span>
            ),
          },
        ]}
      />
      {t && (
        <Modal title={t.title} onClose={() => setSelected("")}>
          <Badge>{t.status}</Badge>
          <p className="fine-print">
            Phụ trách: {data.employees.find((e) => e.id === t.assignee)?.name} ·
            Tệp demo: {t.attachment || "Chưa có"}
          </p>
          {council && <p className="fine-print">{t.id} · Bản {t.revision ?? "1"} · Hạn xử lý {dateTime(deadline(t))}</p>}
          {internal && <details className="panel">
            <summary>Trao đổi nội bộ{overdue(t,now) && !t.escalatedAt ? " · Quá hạn" : ""}</summary>
            <Timeline events={data.ticketNotes?.[t.id] ?? []}/>
            {t.status !== "Đã giải quyết" && <>
              <Field label="Ghi chú hoặc lý do chuyển cấp">
                <textarea value={reason} onChange={e => setReason(e.target.value)}/>
              </Field>
              <div className="form-actions">
                <Action label="Lưu ghi chú nội bộ" disabled={!reason.trim()} action={()=>triage("note")}/>
                {session?.role === "support" && overdue(t,now) && !t.escalatedAt &&
                  <Action label="Chuyển cho quản lý" disabled={!reason.trim()} action={()=>triage("escalate")}/>}
              </div>
            </>}
          </details>}
          {council && <h3>Hội thoại với khách</h3>}
          {t.messages.map((m, i) => (
            <div className="chat-bubble" key={i}>
              {m.text}
              <small>
                {m.actor} · {dateTime(m.at)}
              </small>
            </div>
          ))}
          <Field label="Nội dung trả lời">
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
            />
          </Field>
          <div className="form-actions">
            <Button
              className="secondary"
              onClick={() => {
                setEdit(t);
                setSelected("");
              }}
            >
              {council ? "Cập nhật / đánh giá" : "Cập nhật / chuyển cấp / đánh giá"}
            </Button>
            <Action
              label="Gửi vào hội thoại demo"
              className=""
              action={async () => {
                await run({ type: "ticket-message", id: t.id, text: reply, revision: t.revision ?? "1" });
                setReply("");
              }}
            />
          </div>
        </Modal>
      )}
      {edit !== undefined && (
        <EntityForm
          entity="tickets"
          defaults={!edit && linked ? {title:"Bàn giao · "+linkedLabel, message:"Tôi cần hỗ trợ về hồ sơ bàn giao "+linkedLabel+"."} : undefined}
          title={edit ? "Cập nhật yêu cầu hỗ trợ" : "Tạo yêu cầu hỗ trợ"}
          record={edit || undefined}
          onClose={() => setEdit(undefined)}
        />
      )}
    </>
  );
}
export function Marketing() {
  const { data, session, run } = useDemo();
  const [edit, setEdit] = useState<Campaign | null | undefined>(),
    [selected, setSelected] = useState("");
  const c = data.campaigns.find((c) => c.id === selected);
  const pending = data.approvals.some(
    (a) =>
      a.kind === "campaign" && a.recordId === c?.id && a.status === "PENDING",
  );
  return (
    <>
      <div className="form-actions" style={{ marginTop: 0, marginBottom: 24 }}>
        {session && canWrite(session.role, "campaigns") && (
          <Button onClick={() => setEdit(null)}>Tạo chiến dịch</Button>
        )}
      </div>
      {council&&<p className="fine-print">Xem trước email · {data.customers.filter(c=>mayEmail(data,c.id)).length} khách đồng ý theo thông báo v5.1 · Không gửi thật</p>}
      <DataTable
        rows={data.campaigns}
        searchText={(c) => `${c.title} ${c.source}`}
        onSelect={(c) => setSelected(c.id)}
        columns={[
          {
            key: "title",
            label: "Chiến dịch",
            render: (c) => <strong>{c.title}</strong>,
          },
          { key: "audience", label: "Phân khúc", render: (c) => c.audience },
          { key: "source", label: "Nguồn", render: (c) => c.source },
          {
            key: "budget",
            label: "Ngân sách demo",
            render: (c) => money(c.budget),
          },
          {
            key: "status",
            label: "Trạng thái",
            render: (c) => <Badge>{c.status}</Badge>,
          },
        ]}
      />
      {c && (
        <Modal title={c.title} onClose={() => setSelected("")}>
          <p>
            {c.audience} · Ngày bắt đầu: {c.startDate}
          </p>
          <div className="document-preview">
            <h2>Mẫu nội dung</h2>
            <p>{c.content}</p>
          </div>
          <p>
            Leads cùng nguồn {c.source}:{" "}
            {data.leads.filter((l) => l.source === c.source).length}. Chỉ số
            nguồn không khẳng định tất cả leads đến từ chiến dịch này.
          </p>
          <div className="actions">
            {session && canWrite(session.role, "campaigns") && (
              <>
                <Button
                  disabled={pending}
                  className="secondary"
                  onClick={() => {
                    setEdit(c);
                    setSelected("");
                  }}
                >
                  Chỉnh nội dung
                </Button>
                <Action
                  label="Gửi duyệt nội dung"
                  disabled={
                    pending || !["Bản nháp", "Cần chỉnh sửa"].includes(c.status)
                  }
                  action={() =>
                    run({
                      type: "request",
                      kind: "campaign",
                      id: c.id,
                      reason:
                        "Duyệt nội dung chiến dịch trước khi phát hành demo.",
                      value: "",
                    })
                  }
                />
                <Action
                  label="Xóa bản nháp"
                  disabled={pending || c.status !== "Bản nháp"}
                  confirm
                  action={async () => {
                    await run({
                      type: "delete",
                      entity: "campaigns",
                      id: c.id,
                    });
                    setSelected("");
                  }}
                />
              </>
            )}
          </div>
          <Timeline
            events={data.approvals
              .filter((a) => a.recordId === c.id)
              .flatMap((a) => a.history)}
          />
        </Modal>
      )}
      {edit !== undefined && (
        <EntityForm
          entity="campaigns"
          title={edit ? "Chỉnh sửa chiến dịch" : "Tạo chiến dịch"}
          record={edit || undefined}
          onClose={() => setEdit(undefined)}
        />
      )}
    </>
  );
}
export function Contracts({record}:{record?:string}) {
  const { data, session, run } = useDemo();
  const [selected, setSelected] = useState(""),
    [edit, setEdit] = useState<Contract | undefined>();
  const rows = data.contracts.filter(
    (c) => session?.role !== "buyer" || (c.customerId === session.id&&(!record||c.reservationId===record)),
  );
  const unitFor=(c:Contract)=>data.reservations.find(r=>r.id===c.reservationId)?.propertyId;
  const c = rows.find((c) => c.id === selected);
  const [replacement, setReplacement] = useState("");
  const writable = council ? session?.role === "legal" : ["legal", "manager", "admin", "platform"].includes(
    session?.role || "",
  );
  const eligible = data.reservations.filter(
    (r) => r.status === "DEPOSIT_CONFIRMED",
  );
  return (
    <>
      {writable && eligible.length > 0 && (
        <section className="panel">
          <h3>Hồ sơ đủ điều kiện tạo hợp đồng</h3>
          {eligible.map((r) => (
            <div className="activity-row" key={r.id}>
              <p>
                Căn {r.propertyId} ·{" "}
                {data.customers.find((c) => c.id === r.buyerId)?.name}
              </p>
              <Action
                label="Tạo dự thảo"
                action={() =>
                  run({ type: "contract", id: r.id, action: "draft" })
                }
              />
            </div>
          ))}
        </section>
      )}
      <DataTable
        rows={rows}
        searchText={(c) => [c.id,contractCode(c.id),unitFor(c),c.status,data.customers.find(x=>x.id===c.customerId)?.name].join(" ")}
        onSelect={(c) => setSelected(c.id)}
        columns={[
          {
            key: "id",
            label: "Mã hợp đồng",
            render: (c) => (
              <span title={c.id} style={{ whiteSpace: "nowrap", fontWeight: 600 }}>
                {contractCode(c.id)}
                <small style={{display:"block"}}>Căn {unitFor(c) ?? "chưa xác định"}</small>
              </span>
            ),
          },
          {
            key: "customer",
            label: "Khách hàng",
            render: (c) =>
              data.customers.find((x) => x.id === c.customerId)?.name,
          },
          {
            key: "status",
            label: "Trạng thái",
            render: (c) => <Badge>{c.status}</Badge>,
          },
          {
            key: "version",
            label: "Phiên bản",
            render: (c) => `v${c.version}`,
          },
          {
            key: "due",
            label: "Hạn xử lý",
            render: (c) => <span style={{ whiteSpace: "nowrap" }}>{c.dueDate}</span>,
          },
        ]}
      />
      {!rows.length && (
        <p className="fine-print">
          Hợp đồng được tạo từ đặt cọc đã xác nhận, không tạo hồ sơ độc lập mất
          liên kết. Để trải nghiệm ngay hợp đồng v2, tiến độ 4 đợt, sổ cái quỹ
          chung và bàn giao, hãy đăng nhập <strong>Quản trị công ty</strong> →{" "}
          <strong>Mô phỏng</strong> → <strong>Vận hành đầy đủ (Live Ops)</strong>.
        </p>
      )}
      {c && (
        <Modal wide title={`Hợp đồng ${contractCode(c.id)}`} onClose={() => {setReplacement(""); setSelected("");}}>
          <div className="detail-grid">
            <div className="document-preview">
              <ArtImage
                src="/brand/arvessa-primary.svg"
                alt="ARVESSA"
                width="210"
                height="42"
              />
              <h2>Hồ sơ giao dịch mô phỏng</h2>
              <p>Phiên bản {c.version} · Không có giá trị pháp lý</p>
              <p>
                Khách hàng:{" "}
                {data.customers.find((x) => x.id === c.customerId)?.name}
              </p>
              <p>
                Căn:{" "}
                {
                  data.reservations.find((r) => r.id === c.reservationId)
                    ?.propertyId
                }
              </p>
              <p>Trạng thái: {c.status}</p>
              <a className="underlined-link" download={`ARVESSA-${contractCode(c.id)}-v${c.version}.txt`}
                href={"data:text/plain;charset=utf-8,"+encodeURIComponent([
                  "ARVESSA · HỒ SƠ MÔ PHỎNG · KHÔNG CÓ GIÁ TRỊ PHÁP LÝ",
                  `Hợp đồng ${contractCode(c.id)} · Phiên bản ${c.version} · ${c.status}`,
                  "Căn "+data.reservations.find(r=>r.id===c.reservationId)?.propertyId,
                  "Người mua "+data.customers.find(x=>x.id===c.customerId)?.name,
                  ...c.checklist, c.comment,
                ].join("\n"))}>Tải bản tóm tắt phiên bản {c.version}</a>
              <p>
                {c.status === "Đã ký demo" ? "Bản đã ký trong phiên trải nghiệm." : "Bản xem trước · chưa có hiệu lực."}
              </p>
              <p>Nhận xét: {c.comment || "Chưa có nhận xét."}</p>
              <p>Tệp demo: {c.attachment || "Chưa đính kèm"}</p>
            </div>
            <section>
              <h3>Lịch sử phiên bản</h3>
              {council && writable && !!c.versions?.length && <ContractChanges contract={c}/>}
              {(c.versions || []).map((v) => (
                <details key={v.version}>
                  <summary>
                    Phiên bản {v.version} · {dateTime(v.at)}
                  </summary>
                  <p>
                    {v.comment || "Chưa có nhận xét"}
                    <br />
                    {v.attachment || "Không có tệp"}
                    <br />
                    {v.checklist.join(", ")}
                  </p>
                </details>
              ))}
              <p>Phiên bản hiện tại: {c.version}</p>
              <h3>Checklist hồ sơ</h3>
              {c.checklist.length ? (
                c.checklist.map((s) => <p key={s}>✓ {s}</p>)
              ) : (
                <p>Chưa xác nhận mục kiểm tra.</p>
              )}
              <h3>Hành động cần thực hiện</h3>
              <p>
                {c.status === "Đã ký demo" ? "Đã hoàn tất ký. Xem lịch thanh toán và liên hệ bộ phận chăm sóc khách hàng để xác nhận ngày bàn giao."
                  : c.status.includes("hủy") ? "Hồ sơ đã đóng. Giữ bản này để đối chiếu."
                  : c.status === "Chờ ký" ? "Kiểm tra phiên bản và thông tin người mua trước khi ký."
                  : c.status.includes("Chờ") ? "Phòng pháp chế đang rà soát hồ sơ."
                  : writable ? "Rà soát điều khoản và bổ sung đủ tài liệu trước khi gửi duyệt."
                  : "Phòng pháp chế đang hoàn thiện bản dự thảo. Liên hệ chuyên viên nếu thông tin chưa chính xác."}
              </p>
              {writable &&
                !["Đã ký demo", "Đã hủy sau hoàn cọc"].includes(c.status) && (
                  <div className="form-stack">
                    <Button
                      className="secondary"
                      onClick={() => {
                        setEdit(c);
                        setSelected("");
                      }}
                      disabled={council && !["Bản nháp","Cần chỉnh sửa"].includes(c.status)}
                    >
                      Cập nhật checklist / phiên bản
                    </Button>
                    <Action
                      label="Gửi rà soát và phê duyệt"
                      disabled={council && (!["Bản nháp","Cần chỉnh sửa"].includes(c.status) ||
                        (!!c.editedBy && session?.id !== c.editedBy))}
                      action={() =>
                        run({ type: "contract", id: c.id, version:c.version, action: "review" })
                      }
                    />
                    <Action
                      label="Ký hợp đồng mô phỏng"
                      confirm
                      disabled={c.status !== "Chờ ký" || (council && c.version !== c.approvedVersion)}
                      action={() =>
                        run({ type: "contract", id: c.id, version:c.version, action: "sign" })
                      }
                    />
                    {council && c.status === "Chờ ký" && <>
                      <Field label="Lý do lập bản thay thế">
                        <textarea value={replacement} onChange={event=>setReplacement(event.target.value)}/>
                      </Field>
                      <p>Phải duyệt lại bản mới trước khi ký.</p>
                      <Action confirm label="Lập bản thay thế" disabled={!replacement.trim()}
                        action={async ()=>{
                          await run({type:"contract",action:"revise",id:c.id,version:c.version,text:replacement});
                          setReplacement("");
                        }}/>
                    </>}
                  </div>
                )}
              <h3 style={{ marginTop: 25 }}>Lịch sử phê duyệt</h3>
              <Timeline
                events={data.approvals
                  .filter((a) => a.recordId === c.id)
                  .flatMap((a) => a.history)}
              />
            </section>
          </div>
        </Modal>
      )}
      {edit && (
        <EntityForm
          entity="contracts"
          title="Cập nhật hồ sơ hợp đồng"
          record={edit}
          onClose={() => setEdit(undefined)}
        />
      )}
    </>
  );
}
