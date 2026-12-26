"use client";
import {canReceive} from "@/domain/operations";
import { ContractChanges } from "../crm/contract-changes";
import { council } from "@/lib/council";
import { brand } from "@/lib/brand";
import { ArtImage } from "@/components/art-image";
import { useNow } from "@/lib/use-now";
import { useState } from "react";
import { useDemo } from "@/services/store";
import { Employee, roles, roleNames } from "@/domain/types";
import {
  canApprove,
  canWrite,
  canModule,
  crmModules,
  managementModules,
  moduleNames,
  samePerson,
} from "@/domain/permissions";
import { dateTime, money } from "@/domain/format";
import {
  DataTable,
  Button,
  Badge,
  Modal,
  Field,
  Action,
  Timeline,
} from "@/components/ui";
import { EntityForm } from "@/components/entity-form";
import { LuxurySelect } from "@/components/luxury-select";
export function Approvals() {
  const { data, session, run } = useDemo();
  const [filter, setFilter] = useState("PENDING"),
    [selected, setSelected] = useState(""),
    [reason, setReason] = useState("");
  const rows = data.approvals.filter((a) => !filter || a.status === filter);
  const a = data.approvals.find((a) => a.id === selected);
  const contract = council && a?.kind === "contract" && session?.role === "legal"
    ? data.contracts.find(ct=>ct.id===a.recordId && String(ct.version)===a.value) : null;
  return (
    <>
      <div className="results-toolbar">
        <div style={{ minWidth: 190 }}>
          <LuxurySelect
            ariaLabel="Lọc trạng thái phê duyệt"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "PENDING", label: "Chờ duyệt" },
              { value: "APPROVED", label: "Đã duyệt" },
              { value: "REJECTED", label: "Từ chối" },
              { value: "", label: "Toàn bộ lịch sử" },
            ]}
          />
        </div>
        <span className="fine-print">
          {rows.length} yêu cầu · Phê duyệt tác động ngay đến hồ sơ liên quan trong demo.
        </span>
      </div>
      <DataTable
        rows={rows}
        searchText={(a) => `${a.kind} ${a.reason} ${a.recordId}`}
        onSelect={(a) => {
          setSelected(a.id);
          setReason("");
        }}
        columns={[
          {
            key: "kind",
            label: "Loại yêu cầu",
            render: (a) =>
              ({
                extension: "Gia hạn giữ căn",
                refund: "Hoàn tiền demo",
                adjustment: "Điều chỉnh cọc demo",
                price: "Thay đổi giá",
                status: "Thay đổi tình trạng",
                contract: "Duyệt hợp đồng",
                campaign: "Duyệt nội dung",
              })[a.kind],
          },
          {
            key: "record",
            label: "Hồ sơ liên quan",
            render: (a) => a.recordId,
          },
          { key: "reason", label: "Lý do", render: (a) => a.reason },
          {
            key: "by",
            label: "Người yêu cầu",
            render: (a) => roleNames[a.requestedBy],
          },
          {
            key: "status",
            label: "Trạng thái",
            render: (a) => <Badge>{a.status}</Badge>,
          },
        ]}
      />
      {a && (
        <Modal title="Chi tiết phê duyệt" onClose={() => setSelected("")}>
          <Badge>{a.status}</Badge>
          <p style={{ marginTop: 20 }}>
            Hồ sơ: {a.recordId}
            <br />
            Lý do: {a.reason}
            <br />
            Giá trị đề nghị: {["price","adjustment","refund"].includes(a.kind)&&/^\d+$/.test(a.value)?money(Number(a.value)):a.value || "Theo chính sách demo"}
            <br/>Mã yêu cầu {a.id} · {roleNames[a.requestedBy]}
          </p>
          {contract && <ContractChanges contract={contract}/>}
          <Timeline events={a.history} />
          {session &&
          canApprove(session.role, a.kind) &&
          !samePerson(session, {
            id: a.requestedById,
            personId: data.employees.find((e) => e.id === a.requestedById)?.personId,
          }) &&
          (a.requestedById ? a.requestedById !== session.id : a.requestedBy !== session.role) &&
          a.status === "PENDING" ? (
            <>
              <Field label="Ý kiến phê duyệt / từ chối">
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </Field>
              <div className="form-actions">
                <Action
                  label="Từ chối yêu cầu"
                  confirm
                  action={() =>
                    run({ type: "approve", id: a.id, approve: false, reason })
                  }
                />
                <Action
                  label="Phê duyệt yêu cầu"
                  className=""
                  confirm
                  action={() =>
                    run({ type: "approve", id: a.id, approve: true, reason })
                  }
                />
              </div>
            </>
          ) : (
            <p className="info-box">
              {a.status !== "PENDING"
                ? "Yêu cầu đã xử lý; xem lịch sử để theo dõi."
                : "Vai trò hiện tại chỉ được xem yêu cầu này, không được phê duyệt."}
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
export function Teams() {
  const { data, session, run } = useDemo();
  const [edit, setEdit] = useState<Employee | null | undefined>(),
    [from, setFrom] = useState("staff-sales"),
    [to, setTo] = useState("staff-leader");
  const now=useNow();
  const [reason,setReason]=useState("Điều phối hồ sơ");
  const staffName = (id: string) =>
    data.employees.find((e) => e.id === id)?.name ?? id;
  const team=data.employees.find(e=>e.id===session?.id)?.team;
  const people=data.employees.filter(e=>!council || session?.role!=="leader" || (!!team && e.team===team));
  const visits=data.appointments.filter(a=>Date.parse(a.date)>=now && ["Chờ xác nhận","Đã xác nhận"].includes(a.status));
  const moving=visits.filter(a=>a.staff===from);
  const clash=moving.some(a=>visits.some(v=>v.staff===to && Date.parse(a.date)===Date.parse(v.date)));
  return (
    <>
      <div className="form-actions" style={{ marginTop: 0, marginBottom: 24 }}>
        {session && canWrite(session.role, "employees") && (
          <Button onClick={() => setEdit(null)}>Thêm nhân sự demo</Button>
        )}
      </div>
      <DataTable
        rows={people}
        searchText={(e) => `${e.name} ${e.team} ${roleNames[e.role]}`}
        onSelect={
          session && canWrite(session.role, "employees") ? setEdit : undefined
        }
        columns={[
          {
            key: "name",
            label: "Nhân sự",
            render: (e) => <strong>{e.name}</strong>,
          },
          {key:"branch",label:"Chi nhánh",render:e=><>{e.branch||"Trụ sở"}{e.moves?.length?<details><summary>Lịch sử</summary>{e.moves.map((m,i)=><p key={i}>{m.from} → {m.to} · {new Date(m.at).toLocaleString("vi-VN")} · {staffName(m.by)}</p>)}</details>:null}</>},
          { key: "team", label: "Phòng ban", render: (e) => e.team },
          { key: "role", label: "Vai trò", render: (e) => roleNames[e.role] },
          {
            key: "work",
            label: "Công việc đang mở",
            render: (e) =>
              data.tasks.filter(
                (t) => t.assignee === e.id && t.status !== "Hoàn thành",
              ).length,
          },
          {
            key: "active",
            label: "Trạng thái",
            render: (e) => <Badge>{e.active ? "Hoạt động" : "Tạm dừng"}</Badge>,
          },
        ]}
      />
      <section className="panel" style={{ marginTop: 25 }}>
        <h3>Chuyển giao trách nhiệm</h3>
        <p className="fine-print">
          Hồ sơ khách hàng, cơ hội, công việc và lịch tham quan sắp tới sẽ được
          giao cho nhân sự nhận.
        </p>
        <div className="form-grid">
          <Field label="Từ nhân sự">
            <select value={from} onChange={(e) => {const value=e.target.value;setFrom(value);setTo(people.find(p=>canReceive(people.find(a=>a.id===value),p,data))?.id??"")}}>
              {people.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sang nhân sự">
            <select value={to} onChange={(e) => setTo(e.target.value)}>
              {people
                .filter((e) => canReceive(people.find(a=>a.id===from),e,data))
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
            </select>
          </Field>
        </div>
        <Field label="Lý do bàn giao"><input value={reason} onChange={e=>setReason(e.target.value)}/></Field>
        {!to&&<p role="status">Chưa có người nhận cùng nhóm đủ quyền xử lý.</p>}
        {data.transfers?.filter(t=>people.some(p=>p.id===t.from)).slice(0,3).map((t,i)=><p key={i}>{staffName(t.from)} → {staffName(t.to)} · {t.reason} · {staffName(t.by)} · {new Date(t.at).toLocaleString("vi-VN")}</p>)}
        {council && <p role="status">Sẽ chuyển {data.leads.filter(l=>l.assignee===from).length} lead, {data.customers.filter(l=>l.assignee===from).length} khách, {data.opportunities.filter(l=>l.assignee===from).length} cơ hội, {moving.length} lịch sắp tới, {data.tickets.filter(t=>t.assignee===from&&t.status!=="Đã giải quyết").length} phiếu, {data.handovers?.filter(h=>h.assignee===from&&h.status!=="DELIVERED").length??0} bàn giao và {data.tasks.filter(t=>t.assignee===from&&t.status!=="Hoàn thành").length} việc mở. Giữ nguyên lịch sử.
          {from===to?" Chọn hai nhân sự khác nhau.":clash?" Trùng giờ. Đổi lịch trước khi chuyển.":""}</p>}
        <div className="form-actions">
          <Action
            disabled={council&&(!reason.trim()||from===to||clash||!people.some(e=>e.id===from)||!canReceive(people.find(e=>e.id===from), people.find(e=>e.id===to),data))}
            label="Chuyển giao hồ sơ demo"
            confirm
            action={() => run({ type: "transfer", from, to,reason })}
          />
        </div>
      </section>
      {edit !== undefined && (
        <EntityForm
          entity="employees"
          title={edit ? "Cập nhật nhân sự & vai trò" : "Thêm nhân sự"}
          record={edit || undefined}
          onClose={() => setEdit(undefined)}
        />
      )}
    </>
  );
}
export function Security() {
  const { data, session, expireSession } = useDemo();
  const [scope, setScope] = useState<"crm" | "management">("crm");
  return (
    <>
      <section className="panel">
        <div className="panel-header">
          <h2>Phân quyền theo vai trò</h2>
          <select
            aria-label="Không gian phân quyền"
            value={scope}
            onChange={(e) => setScope(e.target.value as typeof scope)}
          >
            <option value="crm">CRM</option>
            <option value="management">Quản lý</option>
          </select>
        </div>
        <div className="table-scroll" role="region" aria-label="Ma trận phân quyền" tabIndex={0}>
          <table className="permission-table">
            <thead>
              <tr>
                <th>Module</th>
                {roles
                  .filter((r) => r !== "buyer")
                  .map((r) => (
                    <th key={r}>{roleNames[r]}</th>
                  ))}
              </tr>
            </thead>
            <tbody>
              {(scope === "crm" ? crmModules : managementModules).map((m) => (
                <tr key={m}>
                  <th>{moduleNames[m]}</th>
                  {roles
                    .filter((r) => r !== "buyer")
                    .map((r) => (
                      <td key={r}>
                        {canModule(r, scope, m) ? "✓ Có" : "— Không"}
                      </td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="info-box">
          Quyền UI được định nghĩa theo vai trò. Thay vai trò nhân sự ở Đội ngũ;
          thiết kế quyền này chưa bảo vệ dữ liệu thực ở server.
        </p>
      </section>
      <section className="panel">
        <h3>Phiên trình duyệt hiện tại</h3>
        <p>
          {session?.name} · {session ? roleNames[session.role] : ""}
        </p>
        <p className="fine-print">
          Hết hạn: {session ? dateTime(session.expiresAt) : ""}. Không quản lý
          thiết bị hay phiên thật bên ngoài trình duyệt.
        </p>
        <Button className="secondary" onClick={expireSession}>
          Thu hồi phiên demo hiện tại
        </Button>
      </section>
      <DataTable
        rows={data.audit}
        searchText={(a) => `${a.action} ${a.actor} ${a.recordId}`}
        columns={[
          { key: "at", label: "Thời gian", render: (a) => dateTime(a.at) },
          { key: "actor", label: "Vai trò", render: (a) => roleNames[a.actor] },
          { key: "action", label: "Hành động", render: (a) => a.action },
          {
            key: "record",
            label: "Hồ sơ",
            render: (a) => a.recordId || "Thiết lập",
          },
        ]}
      />
    </>
  );
}
export function Cms({ settings = false }: { settings?: boolean }) {
  const { data, run, session } = useDemo();
  const [revision, setRevision] = useState(data.cmsHistory?.length ?? 1);
  const [headline, setHeadline] = useState(data.cms.headline),
    [subtitle, setSubtitle] = useState(data.cms.subtitle),
    [featured, setFeatured] = useState(data.cms.featuredProject),
    [company, setCompany] = useState(data.cms.company),
    [policy, setPolicy] = useState(data.cms.policy),
    [features, setFeatures] = useState(data.cms.features.join(","));
  return (
    <div className="dashboard-grid">
      <section className="panel">
        <div className="panel-header">
          <h2>{settings ? "Cấu hình workspace" : "Nội dung website"}</h2>
        </div>
        <div className="form-stack">
          {settings ? (
            <>
              <Field label="Tên tổ chức demo">
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </Field>
              <Field label="Nhóm tính năng được giới thiệu">
                <input
                  value={features}
                  onChange={(e) => setFeatures(e.target.value)}
                />
              </Field>
              {session?.role === "admin" && (
                <Action label="Đặt lại toàn bộ dữ liệu demo" confirm
                  action={() => run({ type: "reset", confirmed: true })} />
              )}
              <p className="fine-print">
                Cấu hình giới thiệu khả năng; không phải công cụ bật/tắt bảo mật
                hay tenant isolation.
              </p>
            </>
          ) : (
            <>
              <Field label="Tiêu đề landing">
                <textarea
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                />
              </Field>
              <Field label="Dòng mô tả">
                <textarea
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
              </Field>
              <Field label="Dự án được ưu tiên">
                <select
                  value={featured}
                  onChange={(e) => setFeatured(e.target.value)}
                >
                  {data.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}
          <Field label="Nội dung chính sách demo">
            <textarea
              value={policy}
              onChange={(e) => setPolicy(e.target.value)}
            />
          </Field>
          {council && !settings && <details>
            <summary>Xem trước nội dung</summary>
            <h2 style={{whiteSpace:"pre-line", overflowWrap:"anywhere"}}>{headline}</h2>
            <p>{subtitle}</p>
            <small>{data.projects.find(p=>p.id===featured)?.name} · {policy}</small>
          </details>}
          <Action
            label="Lưu cấu hình demo"
            className=""
            action={async () => {
              await run({
                type: "cms", revision,
                values: settings ? { company, policy, features }
                  : { headline, subtitle, featuredProject: featured, policy },
              });
              if (council) setRevision(revision+1);
            }}
          />
          {council && !settings && <section aria-label="Lịch sử xuất bản">
            <h3>Đang hiển thị · Bản {data.cmsHistory?.length ?? 1}</h3>
            {data.cmsHistory?.map(({content,actor,at,restoredFrom},i)=>
              <details key={i}>
                <summary>Bản {i+1} · {actor}{at ? " · "+dateTime(at) : ""}</summary>
                {restoredFrom && <p>Khôi phục từ bản {restoredFrom}</p>}
                <strong>{content.headline}</strong>
                <p>{content.subtitle}</p>
                <p>{data.projects.find(p=>p.id===content.featuredProject)?.name} · {content.policy}</p>
                {i+1 < revision && <Action confirm label={"Khôi phục nội dung bản "+(i+1)}
                  action={async ()=>{
                    await run({type:"cms-restore",revision,version:i+1,key:"restore/"+revision+"/"+(i+1)});
                    setRevision(revision+1);
                    setHeadline(content.headline);
                    setSubtitle(content.subtitle);
                    setFeatured(content.featuredProject);
                    setPolicy(content.policy);
                  }}/>}
              </details>).reverse()}
          </section>}
        </div>
      </section>
      <section>
        <div className="panel">
          <h3>{settings ? "Gói trình diễn" : "Nhận diện được kế thừa"}</h3>
          {settings ? (
            <>
              <Badge>ENTERPRISE DEMO</Badge>
              <p>01 workspace · 17 vai trò nghiệp vụ (+ 1 kỹ thuật) · 03 dự án minh họa</p>
              <p>
                Không có hóa đơn, phí đăng ký hay thanh toán thuê bao. Màn hình
                đa công ty dưới đây chỉ trình bày cấu trúc dự kiến.
              </p>
            </>
          ) : (
            <>
              <ArtImage
                src={
                  data.preferences.theme === "dark"
                    ? brand.inverse
                    : brand.primary
                }
                alt="ARVESSA"
                width="300"
                height="60"
              />
              <p>Architecture · Vision · Experience</p>
              <p>
                Nhận diện Architectural Aperture. Bộ màu và typography thống
                nhất với public website.
              </p>
            </>
          )}
        </div>
        <div className="panel">
          <h3>{settings ? "Cấu trúc tổ chức dự kiến" : "Thư viện minh họa"}</h3>
          {settings ? (
            <>
              <p>{company} / Kinh doanh / Chăm sóc / Pháp chế / Tài chính</p>
              <p className="fine-print">
                Dữ liệu demo chỉ thuộc một workspace. Không mô phỏng cách ly
                tenant thật.
              </p>
            </>
          ) : (
            <>
              <ArtImage
                src="/images/residence-courtyard.svg"
                alt="Minh họa sân trong"
                width="600"
                height="375"
              />
              <p className="fine-print">
                Tài nguyên nguyên bản trong public/images. Không tải ảnh cá nhân
                lên server.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
