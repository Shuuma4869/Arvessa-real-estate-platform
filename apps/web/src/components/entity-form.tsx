"use client";
import { useState } from "react";
import { council } from "@/lib/council";
import { appointmentStatuses, inOfficeHours, visitInstant, visitDuration } from "@/domain/appointments";
import { canModule, crmModules, managementModules, moduleNames } from "@/domain/permissions";
import { roles } from "@/domain/types";
import { Entity, EntityRecord } from "@/domain/types";
import { useDemo } from "@/services/store";
import { Field, Button, Modal } from "./ui";
type FormField = {
  key: string;
  label: string;
  type?: string;
  options?: string[];
  required?: boolean;
};
const shared: Record<string, FormField> = {
  name: { key: "name", label: "Họ tên", required: true },
  email: { key: "email", label: "Email demo", type: "email", required: true },
  phone: { key: "phone", label: "Điện thoại demo" },
  budget: { key: "budget", label: "Ngân sách (VND)", type: "number" },
  assignee: { key: "assignee", label: "Người phụ trách", type: "staff" },
  customerId: { key: "customerId", label: "Khách hàng", type: "customer" },
  propertyId: { key: "propertyId", label: "Căn quan tâm", type: "property" },
  priority: {
    key: "priority",
    label: "Ưu tiên",
    options: ["Thấp", "Vừa", "Cao"],
  },
  title: { key: "title", label: "Tiêu đề", required: true },
};
const fields: Record<Entity, FormField[]> = {
  leads: [
    shared.name,
    shared.email,
    shared.phone,
    {
      key: "source",
      label: "Nguồn",
      options: ["Website", "Sự kiện", "Giới thiệu", "Chiến dịch"],
    },
    {
      key: "status",
      label: "Trạng thái",
      options: ["Mới", "Đã liên hệ", "Đã tư vấn", "Đủ điều kiện"],
    },
    shared.priority,
    shared.assignee,
    shared.budget,
    shared.propertyId,
    { key: "notes", label: "Ghi chú / yêu cầu", type: "textarea" },
  ],
  customers: [
    shared.name,
    shared.email,
    shared.phone,
    shared.budget,
    { key: "preferences", label: "Nhu cầu", type: "textarea" },
    shared.assignee,
    { key: "notes", label: "Ghi chú", type: "textarea" },
    {
      key: "consent",
      label: "Cho phép chia sẻ sở thích demo",
      options: ["false", "true"],
    },
  ],
  appointments: [
    shared.customerId,
    shared.propertyId,
    {
      key: "date",
      label: "Ngày giờ tham quan",
      type: "datetime-local",
      required: true,
    },
    { key: "staff", label: "Nhân viên phụ trách", type: "staff" },
    {
      key: "status",
      label: "Trạng thái",
      options: [
        "Chờ xác nhận",
        "Đã xác nhận",
        "Đã check-in",
        "Đã hoàn thành",
        "Đã hủy",
      ],
    },
    { key: "guests", label: "Số người tham quan", options:["1","2","3","4","5","6"] },
    { key: "assistance", label: "Nhu cầu hỗ trợ (nếu có)", type: "textarea" },
    { key: "feedback", label: "Kết quả / phản hồi", type: "textarea" },
  ],
  tasks: [
    shared.title,
    shared.assignee,
    shared.customerId,
    shared.propertyId,
    { key: "opportunityId", label: "Mã cơ hội liên quan" },
    shared.priority,
    { key: "dueDate", label: "Hạn hoàn thành", type: "date", required: true },
    {
      key: "status",
      label: "Trạng thái",
      options: ["Chưa làm", "Đang làm", "Hoàn thành"],
    },
  ],
  tickets: [
    shared.title,
    shared.customerId,
    shared.priority,
    shared.assignee,
    {
      key: "status",
      label: "Trạng thái",
      options: ["Mới", "Đang xử lý", "Chuyển cấp", "Đã giải quyết", "Mở lại"],
    },
    { key: "message", label: "Nội dung yêu cầu", type: "textarea" },
    { key: "attachment", label: "Tệp đính kèm demo", type: "file" },
    {
      key: "rating",
      label: "Đánh giá (1–5)",
      options: ["0", "1", "2", "3", "4", "5"],
    },
  ],
  campaigns: [
    shared.title,
    { key: "audience", label: "Nhóm khách hàng" },
    {
      key: "source",
      label: "Kênh",
      options: ["Website", "Sự kiện", "Giới thiệu", "Chiến dịch"],
    },
    shared.budget,
    { key: "startDate", label: "Ngày bắt đầu", type: "date" },
    { key: "content", label: "Mẫu nội dung", type: "textarea", required: true },
  ],
  employees: [
    shared.name,
    {
      key: "role",
      label: "Vai trò",
      options: [
        "sales",
        "leader",
        "support",
        "legal",
        "finance",
        "manager",
        "admin",
        "hr",
        "platform",
      ],
    },
    { key:"branch", label:"Chi nhánh (áp dụng ngay khi lưu)" },
    { key: "team", label: "Phòng ban" },
    { key: "active", label: "Đang hoạt động", options: ["false", "true"] },
  ],
  opportunities: [
    shared.name,
    shared.customerId,
    shared.propertyId,
    { key: "amount", label: "Giá trị (VND)", type: "number" },
    { key: "expectedDate", label: "Ngày dự kiến chốt", type: "date" },
    { key: "nextAction", label: "Bước tiếp theo" },
  ],
  contracts: [
    { key: "comment", label: "Nhận xét", type: "textarea" },
    { key: "attachment", label: "Tệp phiên bản demo", type: "file" },
    { key: "dueDate", label: "Hạn xử lý", type: "date" },
    {
      key: "checklist",
      label: "Mục đã kiểm tra, phân cách bằng dấu phẩy",
      required: true,
    },
  ],
};
export function EntityForm({
  entity,
  record,
  title,
  onClose,
  onSaved,
  fixedProperty=false,
  defaults = {},
}: {
  entity: Entity;
  record?: EntityRecord;
  title: string;
  onClose: () => void;
  fixedProperty?:boolean;
  onSaved?: (id: string) => void;
  defaults?: Record<string, string>;
}) {
  const { data, session, run } = useDemo();
  const [values, setValues] = useState<Record<string, string>>(() => ({
    ...defaults,
    ...((entity==="appointments" || (council && entity==="tickets"))&&record?{revision:"1"}:{}),
    ...Object.fromEntries(
      Object.entries(record || {}).filter(([k]) => entity !== "tickets" || k !== "messages").map(([k, v]) => [
        k,
        k==="date"&&entity==="appointments"?new Date(visitInstant(String(v))+7*3600000).toISOString().slice(0,16):Array.isArray(v) ? v.join(",") : String(v),
      ]),
    ),
  }));
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      // datetime-local has no offset. Preserve the original on a status-only update.
      const original=record&&"date" in record?record.date:undefined;
      const payload=entity==="appointments"&&values.date?{...values,date:original&&visitInstant(original)===visitInstant(values.date)?original:values.date+":00+07:00"}:values;
      const result = await run({ type: "save", entity, values:payload });
      onSaved?.(result.id);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa lưu được.");
    } finally {
      setBusy(false);
    }
  };
  // Propose a nearby time using only visible records. The command checks all collisions again.
  function suggestTime() {
    const start = Date.parse(values.date + ":00+07:00");
    if (!Number.isFinite(start)) return;
    const customer = session?.role === "buyer" ? session.id : values.customerId;
    const staff = session?.role === "sales" ? session.id : values.staff || "staff-sales";
    for (let step = 1; step <= 48; step++) {
      const candidate = start + step * 30 * 60000;
      if (!inOfficeHours(new Date(candidate).toISOString())) continue;
      if (data.appointments.some(a => a.id !== record?.id && a.status !== "Đã hủy" &&
        (a.customerId === customer || a.staff === staff) && Math.abs(visitInstant(a.date) - candidate) < visitDuration)) continue;
      return new Date(candidate + 7 * 3600000).toISOString().slice(0, 16);
    }
  }
  const option = council && entity === "appointments" && error.includes("Trùng lịch") ? suggestTime() : undefined;
  const ticketStatus =
    entity === "tickets" && record && "status" in record
      ? record.status
      : undefined;
  const canReopen = ticketStatus === "Đã giải quyết";
  const proposed=roles.find(role=>role===values.role);
  const displayed = fields[entity].filter(
    (f) =>
      !(entity === "appointments" && session?.role==="buyer" && (f.key==="feedback" || (!record && f.key==="status"))) &&
      !(entity === "tickets" && record && (f.key === "message" || (council && f.key === "customerId"))) &&
      !(
        entity === "tickets" &&
        session?.role === "buyer" &&
        f.key === "status" &&
        !canReopen
      ) &&
      !(
        session?.role === "buyer" &&
        ["customerId", "assignee", "staff", "notes"].includes(f.key)
      ),
  );
  return (
    <Modal title={title} onClose={onClose}>
      <p className="fine-print">
        {entity==="appointments"&&"Mỗi buổi 30 phút · bắt đầu 08:30–19:30 (UTC+7). "}Chỉ nhập dữ liệu giả lập. Không gửi thông tin ra ngoài trình duyệt.
      </p>
      {council && entity==="employees" && proposed && <details open className="panel">
        <summary>Quyền sau khi lưu · {values.active==="false"?"Tạm khóa":values.team}</summary>
        {values.active!=="false" && <>
          <p>CRM · {crmModules.filter(m=>canModule(proposed,"crm",m)).map(m=>moduleNames[m]).join(", ")||"Không có"}</p>
          <p>Quản lý · {managementModules.filter(m=>canModule(proposed,"management",m)).map(m=>moduleNames[m]).join(", ")||"Không có"}</p>
          <p>Quyền vào màn hình được kiểm riêng với quyền duyệt và phạm vi hồ sơ.</p>
        </>}
      </details>}
      <form onSubmit={submit}>
        <div className="form-grid">
          {displayed.map((f) => {
            const choices =
              entity === "appointments" && f.key === "status" && session
                ? appointmentStatuses(
                    session.role,
                    record && "status" in record ? record.status : undefined,
                  )
                : entity === "tickets" &&
                    f.key === "status" &&
                    session?.role === "buyer" &&
                    canReopen
                  ? ["Đã giải quyết", "Mở lại"]
                  : council && entity === "tickets" && f.key === "status"
                    ? f.options?.filter(option => option === ticketStatus || !["Chuyển cấp", "Mở lại"].includes(option))
                    : f.options;
            const options =
              f.type === "staff"
                ? data.employees
                    .filter((e) => e.active)
                    .map((e) => ({ value: e.id, label: e.name }))
                : f.type === "customer"
                  ? data.customers.map((e) => ({ value: e.id, label: e.name }))
                  : f.type === "property"
                    ? data.properties.map((e) => ({
                        value: e.id,
                        label: `${e.id} · ${e.area} m²`,
                      }))
                    : choices?.map((x) => ({ value: x, label: x }));
            return (
              <Field
                key={f.key}
                label={f.label}
                hint={
                  f.type === "file"
                    ? "Chỉ lưu tên tệp; không tải lên hoặc lưu nội dung."
                    : undefined
                }
              >
                {options ? (
                  <select
                    disabled={fixedProperty&&f.key==="propertyId"}
                    value={values[f.key] ?? ""}
                    onChange={(e) =>
                      setValues({ ...values, [f.key]: e.target.value })
                    }
                  >
                    <option value="">Chọn…</option>
                    {options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea
                    value={values[f.key] || ""}
                    required={f.required}
                    onChange={(e) =>
                      setValues({ ...values, [f.key]: e.target.value })
                    }
                  />
                ) : f.type === "file" ? (
                  <>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.txt"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (
                          file &&
                          !/\.(pdf|png|jpe?g|txt)$/i.test(file.name)
                        ) {
                          setError(
                            "Chỉ nhận tệp PDF, PNG, JPG hoặc TXT cho demo.",
                          );
                          return;
                        }
                        if (file && file.size > 5 * 1024 * 1024) {
                          setError("Tệp demo tối đa 5 MB.");
                          return;
                        }
                        setValues({ ...values, [f.key]: file?.name || "" });
                      }}
                    />
                    <small>{values[f.key]}</small>
                  </>
                ) : (
                  <input
                    type={f.type || "text"}
                    min={f.type === "number" ? 0 : undefined}
                    value={values[f.key] || ""}
                    required={f.required}
                    onChange={(e) =>
                      setValues({ ...values, [f.key]: e.target.value })
                    }
                  />
                )}
              </Field>
            );
          })}
        </div>
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
        {option && <Button className="secondary" type="button" onClick={event => {
          const input = event.currentTarget.form?.querySelector<HTMLInputElement>('input[type="datetime-local"]');
          setValues(current => ({...current, date:option}));
          setError("");
          input?.focus();
        }}>Thử {option.slice(11)} ngày {option.slice(0,10).split("-").reverse().join("/")} · kiểm tra lại khi lưu</Button>}
        <div className="form-actions">
          <Button type="button" className="secondary" onClick={onClose}>
            Quay lại
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Đang lưu…" : "Lưu hồ sơ demo"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
