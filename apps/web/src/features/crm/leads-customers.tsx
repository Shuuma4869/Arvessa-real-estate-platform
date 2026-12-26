"use client";
import { council } from "@/lib/council";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { useDemo } from "@/services/store";
import { Lead, Customer } from "@/domain/types";
import { canWrite } from "@/domain/permissions";
import { money } from "@/domain/format";
import {
  DataTable,
  Button,
  Badge,
  Modal,
  Timeline,
  Action,
} from "@/components/ui";
import { EntityForm } from "@/components/entity-form";
import { LuxurySelect } from "@/components/luxury-select";
import { ReservationCard } from "../reservation/reservation";
export function Leads() {
  const { data, session, run } = useDemo();
  const params=useSearchParams();
  const [edit, setEdit] = useState<Lead | null | undefined>(params.get("create")==="1"?null:undefined),
    [selected, setSelected] = useState(""),
    [mergeTarget, setMergeTarget] = useState(""),
    [pair,setPair]=useState("");
  const status = params.get("crm-status") || "";
  const savedFilters = [...new Map(data.savedSearches
    .filter((search) => search.query.startsWith("crm-status="))
    .map((search) => [search.query, search])).values()];
  const filterQuery = `crm-status=${encodeURIComponent(status)}`;
  function applyStatus(value: string) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("crm-status", value);
    else url.searchParams.delete("crm-status");
    window.history.pushState(null, "", url);
  }
  const writable = !!session && canWrite(session.role, "leads");
  const rows = data.leads.filter((l) => {
    if (session?.role === "sales" && l.assignee !== session.id) return false;
    if (
      session?.role === "agency" &&
      l.agencyId !== session.agencyId &&
      l.assignee !== session.id
    )
      return false;
    return !status || l.status === status;
  });
  const current = rows.find((l) => l.id === selected);
  const candidates=rows.filter(l=>l.id!==selected&&(!council||!["Đã chuyển","Đã hợp nhất"].includes(l.status)));
  const target=candidates.find(l=>l.id===mergeTarget);
  const changed=council && !!mergeTarget && pair!==JSON.stringify([current,target]);
  return (
    <>
      <div className="results-toolbar">
        <div className="actions">
          <div style={{ minWidth: 190 }}>
            <LuxurySelect
              ariaLabel="Lọc trạng thái lead"
              value={status}
              onChange={applyStatus}
              options={[
                { value: "", label: "Tất cả trạng thái" },
                { value: "Mới", label: "Mới" },
                { value: "Đã liên hệ", label: "Đã liên hệ" },
                { value: "Đã tư vấn", label: "Đã tư vấn" },
                { value: "Đủ điều kiện", label: "Đủ điều kiện" },
                { value: "Đã chuyển", label: "Đã chuyển" },
              ]}
            />
          </div>
          <Action
            label="Lưu bộ lọc"
            disabled={savedFilters.some((filter) => filter.query === filterQuery)}
            action={() =>
              run({
                type: "search",
                name: `CRM Lead: ${status || "Tất cả"}`,
                query: filterQuery,
              })
            }
          />
        </div>
        {writable && (
          <Button onClick={() => setEdit(null)}>
            <Plus size={16} />
            Tạo khách hàng tiềm năng
          </Button>
        )}
      </div>
      {savedFilters.length > 0 && (
        <nav className="actions saved-lead-filters" aria-label="Bộ lọc lead đã lưu">
          {savedFilters.map((filter) => {
            const value = new URLSearchParams(filter.query).get("crm-status") || "";
            return (
              <Link key={filter.query} href={`/crm/leads?${filter.query}`}
                aria-current={value === status ? "page" : undefined}>
                {value || "Tất cả trạng thái"}
              </Link>
            );
          })}
        </nav>
      )}
      <DataTable
        rows={rows}
        searchText={(l) => `${l.name} ${l.email} ${l.phone}`}
        onSelect={(l) => {setMergeTarget(""); setSelected(l.id)}}
        columns={[
          {
            key: "name",
            label: "Khách hàng",
            render: (l) => (
              <>
                <strong>{l.name}</strong>
                <small>{l.email}</small>
              </>
            ),
          },
          { key: "source", label: "Nguồn", render: (l) => l.source },
          {
            key: "status",
            label: "Trạng thái",
            render: (l) => <Badge>{l.status}</Badge>,
          },
          {
            key: "priority",
            label: "Ưu tiên",
            render: (l) => <Badge>{l.priority}</Badge>,
          },
          {
            key: "owner",
            label: "Phụ trách",
            render: (l) =>
              data.employees.find((e) => e.id === l.assignee)?.name,
          },
          { key: "budget", label: "Ngân sách", numberValue: (l) => l.budget, render: (l) => money(l.budget) },
        ]}
      />
      {edit !== undefined && (
        <EntityForm
          entity="leads"
          record={edit || undefined}
          title={
            edit ? "Chỉnh sửa khách hàng tiềm năng" : "Tạo khách hàng tiềm năng"
          }
          onClose={() => setEdit(undefined)}
        />
      )}{" "}
      {current && (
        <Modal title={current.name} onClose={() => setSelected("")}>
          <dl className="stat-list">
            <div>
              <dt>Email</dt>
              <dd>{current.email}</dd>
            </div>
            <div>
              <dt>Điện thoại demo</dt>
              <dd>{current.phone || "Chưa cung cấp"}</dd>
            </div>
            <div>
              <dt>Ngân sách</dt>
              <dd>{money(current.budget)}</dd>
            </div>
            <div>
              <dt>Căn quan tâm</dt>
              <dd>
                <Link href={`/properties/${current.propertyId}`}>
                  {current.propertyId}
                </Link>
              </dd>
            </div>
          </dl>
          <p>{current.notes}</p>
          <Badge>{current.status}</Badge>
          <hr />
          <div className="actions">
            {writable && (
              <>
                <Button
                  className="secondary"
                  onClick={() => {
                    setEdit(current);
                    setSelected("");
                  }}
                >
                  Chỉnh sửa / bổ sung thông tin
                </Button>
                <Action
                  label="Chuyển thành cơ hội"
                  disabled={current.status === "Đã chuyển"}
                  action={() => run({ type: "convert", id: current.id })}
                />
                <Action
                  label="Xóa lead"
                  confirm
                  action={async () => {
                    await run({
                      type: "delete",
                      entity: "leads",
                      id: current.id,
                    });
                    setSelected("");
                  }}
                />
              </>
            )}
          </div>
          <div className="info-box">
            Kiểm tra trùng bằng email khi tạo/sửa. Nếu trùng, giữ hồ sơ hiện có
            và bổ sung thông tin vào ghi chú; không tự xóa lịch sử.
          </div>
          {writable && (
            <details>
              <summary className="fine-print">Xem xét hợp nhất hồ sơ</summary>
              <label className="field">
                <span>Hồ sơ đích</span>
                <select
                  value={mergeTarget}
                  onChange={(e) => {
                    setMergeTarget(e.target.value);
                    setPair(JSON.stringify([current,candidates.find(l=>l.id===e.target.value)]));
                  }}
                >
                  <option value="">Chọn hồ sơ giữ thông tin</option>
                  {candidates
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} · {l.email}
                      </option>
                    ))}
                </select>
              </label>
              <p className="fine-print">
                Ghi chú và lịch sử sẽ được bổ sung sang hồ sơ đích. Hồ sơ nguồn
                giữ lại với trạng thái Đã hợp nhất.
              </p>
              {council && !candidates.length && <p role="status">Không có đích hợp lệ trong danh sách. Kiểm tra bộ lọc và người phụ trách.</p>}
              {changed && <p role="alert">Hồ sơ đã đổi. Chọn lại đích để so sánh.</p>}
              {council && target && !changed && <table className="merge-grid">
                <caption>Xem thay đổi · Giữ thông tin đích, nối ghi chú và lịch sử</caption>
                <thead><tr><th>Trường</th><th>Nguồn</th><th>Giữ lại</th></tr></thead>
                <tbody>{([["name","Tên"],["email","Email"],["phone","Điện thoại"],["assignee","Phụ trách"],["status","Trạng thái"],["propertyId","Căn"],["budget","Ngân sách"]] as const).map(([key,label])=>
                  <tr key={key}><th scope="row">{label}{current[key]!==target[key]&&" · khác"}</th>
                  {[current,target].map(l=><td key={l.id}>{key==="budget"?money(l.budget):l[key]||"—"}</td>)}</tr>)}
                <tr><th>Ghi chú</th><td>{current.notes}</td><td>{target.notes}<br/>{current.notes}</td></tr>
                <tr><th>Lịch sử</th><td>{current.history.length}</td><td>{target.history.length+current.history.length+1} mục sau gộp</td></tr></tbody>
              </table>}
              <Action
                label="Hợp nhất sau khi xem xét"
                confirm
                disabled={!target||changed||(council && ["Đã chuyển","Đã hợp nhất"].includes(current.status))}
                action={() =>
                  run({
                    type: "merge",
                    sourceId: current.id,
                    targetId: mergeTarget,
                    expectedPair:council?pair:undefined,
                  })
                }
              />
            </details>
          )}
          <Timeline events={current.history} />
        </Modal>
      )}
    </>
  );
}
export function Customers() {
  const { data, session } = useDemo();
  const [selected, setSelected] = useState(""),
    [edit, setEdit] = useState<Customer | undefined>();
  const rows = data.customers.filter(
    (c) => session?.role !== "sales" || c.assignee === session.id,
  );
  const c = rows.find((c) => c.id === selected);
  const restricted = ["legal", "finance"].includes(session?.role || "");
  return (
    <>
      <DataTable
        rows={rows}
        searchText={(c) => `${c.name} ${c.email}`}
        onSelect={(c) => setSelected(c.id)}
        columns={[
          {
            key: "name",
            label: "Khách hàng",
            render: (c) => <strong>{c.name}</strong>,
          },
          {
            key: "email",
            label: "Liên hệ",
            render: (c) => (restricted ? "••••@example.test" : c.email),
          },
          { key: "budget", label: "Ngân sách", numberValue: (l) => l.budget, render: (c) => money(c.budget) },
          { key: "needs", label: "Nhu cầu", render: (c) => c.preferences },
          {
            key: "owner",
            label: "Phụ trách",
            render: (c) =>
              data.employees.find((e) => e.id === c.assignee)?.name,
          },
        ]}
      />
      {c && (
        <Modal
          wide
          title={`${c.name} · Customer 360°`}
          onClose={() => setSelected("")}
        >
          <div className="detail-grid">
            <section>
              <h3>Thông tin & nhu cầu</h3>
              <p>
                {restricted
                  ? "Thông tin liên hệ được che theo vai trò demo."
                  : `${c.email} · ${c.phone}`}
              </p>
              <p>{c.preferences}</p>
              <p>{c.notes}</p>
              <p>Ngân sách: {money(c.budget)}</p>
              {session && canWrite(session.role, "customers") && (
                <Button
                  className="secondary"
                  onClick={() => {
                    setEdit(c);
                    setSelected("");
                  }}
                >
                  Cập nhật hồ sơ
                </Button>
              )}
              <hr />
              <h3>Lịch sử tham quan</h3>
              {data.appointments
                .filter((a) => a.customerId === c.id)
                .map((a) => (
                  <p key={a.id}>
                    {a.propertyId} · {a.date.replace("T", " ")} · {a.status}
                    <br />
                    {a.feedback}
                  </p>
                ))}
              <h3>Trao đổi & ghi chú</h3>
              <Timeline
                events={data.leads
                  .filter((l) => l.customerId === c.id)
                  .flatMap((l) => l.history)}
              />
              <h3>Công việc liên quan</h3>
              {data.tasks
                .filter((t) => t.customerId === c.id)
                .map((t) => (
                  <p key={t.id}>
                    {t.title} — {t.status}
                  </p>
                ))}
              <h3>Căn quan tâm</h3>
              {c.consent && c.id === "buyer-demo" ? (
                <div className="actions">
                  {data.favorites.map((id) => (
                    <Link
                      key={id}
                      className="button secondary"
                      href={`/properties/${id}`}
                    >
                      {id}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="info-box">
                  Chưa có quyền chia sẻ sở thích của khách hàng này.
                </p>
              )}
            </section>
            <section>
              <h3>Giữ căn & giao dịch</h3>
              {data.reservations
                .filter((r) => r.buyerId === c.id)
                .map((r) => (
                  <ReservationCard key={r.id} reservation={r} />
                ))}
              {!data.reservations.some((r) => r.buyerId === c.id) && (
                <p>Chưa phát sinh giữ căn.</p>
              )}
              <h3>Thanh toán</h3>
              {data.payments
                .filter(
                  (p) =>
                    data.reservations.find((r) => r.id === p.reservationId)
                      ?.buyerId === c.id,
                )
                .map((p) => (
                  <p key={p.id}>
                    {money(p.amount)} · <Badge>{p.status}</Badge>
                  </p>
                ))}
              <h3>Hợp đồng</h3>
              {data.contracts
                .filter((ct) => ct.customerId === c.id)
                .map((ct) => (
                  <p key={ct.id}>
                    {ct.id} · {ct.status}
                  </p>
                ))}
            </section>
          </div>
        </Modal>
      )}
      {edit && (
        <EntityForm
          entity="customers"
          title="Cập nhật khách hàng"
          record={edit}
          onClose={() => setEdit(undefined)}
        />
      )}
    </>
  );
}
