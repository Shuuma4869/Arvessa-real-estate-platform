"use client";
import {openOpportunity} from "@/domain/operations";
import { balance, confirmed } from "@/domain/payment-balance";
import { statusNames } from "@/domain/reservation";
import type { Property } from "@/domain/types";
import { council } from "@/lib/council";
import { useNow } from "@/lib/use-now";
import { useState } from "react";
import { useDemo } from "@/services/store";
import { csvCell, money } from "@/domain/format";
import { Button, DataTable, Badge } from "@/components/ui";
export function Reports() {
  const now = useNow();
  const { data, notify, session } = useDemo();
  const [project, setProject] = useState(""),
    [period, setPeriod] = useState("all");
  const [level,setLevel]=useState("");
  const [snapshot,setSnapshot]=useState<{id:string;scope:string;rows:{label:string;value:string;items:string[]}[]}>();
  const [drill,setDrill]=useState("");
  const trace=council && session?.role==="manager";
  const scope=data.properties.filter(p=>!project||p.projectId===project);
  const units = scope.filter(
    (p) => !trace || !level || String(p.floor)===level,
  );
  const reservations = data.reservations.filter(
    (r) =>
      units.some((p) => p.id === r.propertyId) &&
      (period === "all" ||
        (r.history[0]?.at || 0) > now - Number(period) * 86400000),
  );
  const payments = data.payments.filter((p) =>
    reservations.some((r) => r.id === p.reservationId),
  );
  const cancelled = reservations.filter((r) =>
    ["HOLD_CANCELLED", "HOLD_EXPIRED"].includes(r.status),
  ).length;
  const indicators = [
    ["Giỏ hàng", units.length],
    ["Yêu cầu giữ căn", reservations.length],
    [
      "Tỷ lệ hủy / hết hạn",
      `${reservations.length ? Math.round((cancelled / reservations.length) * 100) : 0}%`,
    ],
    [
      "Cọc đã xác nhận demo",
      money(
        payments
          .filter((p) => (council ? confirmed(p) : p.status === "CONFIRMED"))
          .reduce((n, p) => n + balance(p), 0),
      ),
    ],
  ];
  const forecast=data.opportunities.filter(o=>units.some(p=>p.id===o.propertyId) &&
    openOpportunity(o));
  if(trace)indicators.push(["Cơ hội mở · hiện tại",money(forecast.reduce((sum,o)=>sum+o.amount,0))]);
  const projectName = (id: string) =>
    data.projects.find((p) => p.id === id)?.name ?? id;
  const details = [
    units.map((p) => `${p.id} · ${projectName(p.projectId)} · Tầng ${p.floor}`),
    reservations.map((r) => `${r.id} · ${r.propertyId}`),
    reservations
      .filter((r) => ["HOLD_CANCELLED", "HOLD_EXPIRED"].includes(r.status))
      .map((r) => `${r.id} · ${statusNames[r.status] ?? r.status}`),
    payments
      .filter(confirmed)
      .map((p) => `${p.id} · ${p.reservationId} · ${money(balance(p))}`),
    forecast.map((o) => `${o.id} · ${o.stage} · ${money(o.amount)}`),
  ];
  const exportCsv = () => {
    const rows = [
      ["Mã căn", "Mã dự án", "Dự án", "Tình trạng", "Giá demo"],
      ...units.map((p) => [
        p.id,
        p.projectId,
        projectName(p.projectId),
        statusNames[p.availability] ?? p.availability,
        p.price,
      ]),
    ];
    const blob = new Blob(
      ["\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8;" },
    );
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "arvessa-inventory-demo.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <div className="results-toolbar">
        <div className="actions">
          <select
            aria-label="Dự án báo cáo"
            value={project}
            onChange={(e) => {setProject(e.target.value);setLevel("")}}
          >
            <option value="">Tất cả dự án</option>
            {data.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {trace && <select aria-label="Tầng báo cáo" value={level} onChange={e=>setLevel(e.target.value)}>
            <option value="">Mọi tầng</option>
            {[...new Set(scope.map(p=>p.floor))].sort((a,b)=>a-b).map(n=><option key={n} value={n}>Tầng {n}</option>)}
          </select>}
          <select
            aria-label="Kỳ báo cáo giao dịch"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="all">Toàn bộ kỳ demo</option>
            <option value="7">7 ngày gần nhất</option>
            <option value="30">30 ngày gần nhất</option>
          </select>
        </div>
        {trace&&<Button onClick={()=>setSnapshot({id:crypto.randomUUID().slice(0,8).toUpperCase(),scope:[new Date(now).toLocaleString("vi-VN"),project?projectName(project):"Mọi dự án",level?"Tầng "+level:"Mọi tầng",period==="all"?"Mọi kỳ":period+" ngày gần nhất"].join(" · "),rows:indicators.map(([label,value],i)=>({label:String(label),value:String(value),items:details[i]}))})}>Chốt báo cáo trong trang</Button>}
        <Button onClick={exportCsv}>Xuất giỏ hàng CSV</Button>
      </div>
      <p>Kỳ áp dụng cho ngày lập yêu cầu giữ căn và tiền cọc liên quan. Tồn kho và cơ hội tính tại thời điểm xem. CSV chỉ gồm tồn kho.</p>
      {snapshot&&<section className="panel"><h3>Bản chốt tạm #{snapshot.id}</h3><p>{snapshot.scope} · Thay thế khi chốt lại, xóa khi rời trang</p>{snapshot.rows.map(row=><details key={row.label}><summary>{row.label} · {row.value}</summary>{row.items.map(line=><p key={line}>{line}</p>)}</details>)}</section>}
      <div className="metric-grid" data-count={indicators.length}>
        {indicators.map(([label, n],index) => (
          <div key={label} className="metric">
            <small>{label}</small>
            <strong style={{ fontSize: String(n).length > 10 ? 20 : 29 }}>
              {n}
            </strong>
            {trace?<details>
              <summary>{["Số căn hiện tại","Số yêu cầu lập trong kỳ","Hủy hoặc hết hạn / "+reservations.length+" yêu cầu","Cọc xác nhận trừ tiền đã hoàn, theo kỳ lập yêu cầu","Tổng giá trị dự kiến, chưa thu"][index]}</summary>
              {details[index].length ? details[index].map(line=><p key={line}>{line}</p>) : <p>Chưa có bản ghi trong bộ lọc.</p>}
            </details>:<span>Tính từ hồ sơ mô phỏng</span>}
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>Tình trạng giỏ hàng</h2>
          </div>
          <div className={trace ? "inventory-breakdown" : "chart-bars"}>
            {[
              ["AVAILABLE", "Còn trống"],
              ["HELD", "Đang giữ"],
              ["RESERVED", "Đã cọc"],
              ["SOLD", "Đã bán"],
            ].map(([status, label]) => {
              const n = units.filter((p) => p.availability === status).length;
              return (
                <button
                  key={status}
                  style={{
                    height: trace ? undefined : `${Math.max(10, (n / Math.max(1, units.length)) * 100)}%`,
                  }}
                  onClick={() => trace ? setDrill(status===drill?"":status) : notify(`${label}: ${n} căn trong bộ lọc.`)}
                  aria-pressed={trace ? status===drill : undefined}
                >
                  <span>{n}</span>
                  {trace && <meter aria-hidden="true" min={0} max={units.length || 1} value={n}/> }
                  <small>{label}</small>
                </button>
              );
            })}
          </div>
          {trace && drill && (
            <p role="status">
              {statusNames[drill as Property["availability"]] ?? drill} ·{" "}
              {units
                .filter((p) => p.availability === drill)
                .map((p) => p.id)
                .join(", ") || "Không có căn"}
            </p>
          )}
        </section>
        <section className="panel">
          <div className="panel-header">
            <h2>Chuyển đổi & hoạt động</h2>
          </div>
          <p>
            Lead → cơ hội:{" "}
            {data.leads.length
              ? Math.round(
                  (data.leads.filter((l) => l.status === "Đã chuyển").length /
                    data.leads.length) *
                    100,
                )
              : 0}
            %
          </p>
          <p>
            Lịch hẹn hoàn thành:{" "}
            {
              data.appointments.filter((a) => a.status === "Đã hoàn thành")
                .length
            }{" "}
            / {data.appointments.length}
          </p>
          <p>
            Cơ hội thành công:{" "}
            {data.opportunities.filter((o) => o.stage === "Thành công").length}{" "}
            / {data.opportunities.length}
          </p>
          <p className="fine-print">
            Chuyển đổi và bảng nhân viên tính trên toàn bộ dữ liệu được xem. Bộ lọc kỳ theo ngày lập yêu cầu giữ căn.
          </p>
        </section>
      </div>
      <DataTable
        rows={data.employees.filter((e) =>
          ["sales", "leader"].includes(e.role),
        )}
        searchText={(e) => `${e.name} ${e.team}`}
        columns={[
          { key: "name", label: "Nhân viên", render: (e) => e.name },
          { key: "team", label: "Nhóm", render: (e) => e.team },
          {
            key: "leads",
            label: "Leads phụ trách",
            render: (e) => data.leads.filter((l) => l.assignee === e.id).length,
          },
          {
            key: "opp",
            label: "Cơ hội",
            render: (e) =>
              data.opportunities.filter((o) => o.assignee === e.id).length,
          },
          {
            key: "won",
            label: "Thành công",
            render: (e) => (
              <Badge>
                {String(
                  data.opportunities.filter(
                    (o) => o.assignee === e.id && o.stage === "Thành công",
                  ).length,
                )}
              </Badge>
            ),
          },
        ]}
      />
    </>
  );
}
