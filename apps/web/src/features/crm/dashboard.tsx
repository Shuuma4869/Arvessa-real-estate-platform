"use client";
import {openOpportunity, funnel} from "@/domain/operations";
import { balance, confirmed } from "@/domain/payment-balance";
import { council } from "@/lib/council";
import { ArtImage } from "@/components/art-image";
import { appointmentInScope } from "@/domain/appointments";
import { useNow } from "@/lib/use-now";
import Link from "next/link";
import { useState } from "react";
import {
  Users,
  TrendingUp,
  CalendarDays,
  ArrowUpRight,
  Clock,
  Building2,
  Bookmark,
  Wallet,
} from "lucide-react";
import { useDemo } from "@/services/store";
import { compactMoney, dateTime } from "@/domain/format";
import { Badge, Empty } from "@/components/ui";
import { Scope } from "@/domain/types";
import { canModule } from "@/domain/permissions";
import { RoleExecutiveDeck } from "../role-dashboards";
import { LuxurySelect } from "@/components/luxury-select";
export default function Dashboard({ scope }: { scope: Scope }) {
  const now = useNow();
  const { data, session } = useDemo();
  const [days, setDays] = useState(30);
  const buyer = scope === "buyer";
  const role = session?.role || "buyer";
  const can = (area: Scope, page: string) => canModule(role, area, page);
  const customerName = buyer
    ? data.customers.find((c) => c.id === session?.id)?.name
    : session?.name;
  const own = (id: string) => !buyer || id === session?.id;
  const reservations = data.reservations.filter((r) => own(r.buyerId)),
    appointments = data.appointments.filter(
      (a) => appointmentInScope(a, session) && a.status !== "Đã hủy",
    );
  const upcoming = appointments
    .filter((a) => {
      const starts = Date.parse(a.date);
      return (
        ["Chờ xác nhận", "Đã xác nhận"].includes(a.status) &&
        starts >= now &&
        starts < now + days * 86400000
      );
    })
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .slice(0, 4);
  const leads = data.leads.filter(
    (l) => session?.role !== "sales" || l.assignee === session.id,
  );
  const opportunities = data.opportunities.filter(
    (o) => session?.role !== "sales" || o.assignee === session.id,
  );
  const payments = data.payments.filter(
    (p) =>
      reservations.some((r) => r.id === p.reservationId) &&
      (council ? confirmed(p) : p.status === "CONFIRMED"),
  );
  const metrics = buyer
    ? [
        [
          "Căn yêu thích",
          data.favorites.length,
          "Theo dõi lựa chọn",
          Building2,
          "properties",
        ],
        [
          "Lịch hẹn",
          appointments.length,
          "Đang lên kế hoạch",
          CalendarDays,
          "appointments",
        ],
        [
          "Yêu cầu giữ căn",
          reservations.length,
          "Theo dõi tiến trình",
          Bookmark,
          "reservations",
        ],
        [
          "Đặt cọc demo",
          compactMoney(payments.reduce((n, p) => n + balance(p), 0)),
          "Chỉ gồm đã xác nhận",
          Wallet,
          "payments",
        ],
      ]
    : role === "finance"
      ? [
          [
            "Cọc đã xác nhận demo",
            compactMoney(payments.reduce((sum, p) => sum + balance(p), 0)),
            "Số liệu mô phỏng",
            Wallet,
            "payments",
          ],
          [
            "Chờ đối soát",
            data.payments.filter((p) => p.status === "VERIFICATION").length,
            "Cần kiểm tra giao dịch",
            Clock,
            "payments",
          ],
          [
            "Đề nghị chờ duyệt",
            data.payments.filter((p) => p.status === "REFUND_REQUESTED").length,
            "Yêu cầu phê duyệt",
            Bookmark,
            "payments",
          ],
          [
            "Giao dịch demo",
            data.payments.length,
            "Lịch sử ghi nhận",
            TrendingUp,
            "reports",
          ],
        ]
      : role === "legal"
        ? [
            [
              "Hợp đồng",
              data.contracts.length,
              "Liên kết đặt cọc",
              Bookmark,
              "contracts",
            ],
            [
              "Đang rà soát",
              data.contracts.filter((c) =>
                ["Bản nháp", "Cần chỉnh sửa"].includes(c.status),
              ).length,
              "Kiểm tra checklist",
              Clock,
              "contracts",
            ],
            [
              "Chờ ký",
              data.contracts.filter((c) => c.status === "Chờ ký").length,
              "Đã qua phê duyệt",
              Users,
              "contracts",
            ],
            [
              "Đã ký demo",
              data.contracts.filter((c) => c.status === "Đã ký demo").length,
              "Không có giá trị pháp lý",
              TrendingUp,
              "contracts",
            ],
          ]
        : role === "support"
          ? [
              [
                "Tickets",
                data.tickets.length,
                "Hồ sơ hỗ trợ",
                Users,
                "support",
              ],
              [
                "Cần xử lý",
                data.tickets.filter((t) => t.status !== "Đã giải quyết").length,
                "Theo dõi hội thoại",
                Clock,
                "support",
              ],
              [
                "Lịch hẹn",
                appointments.length,
                "Điều phối trải nghiệm",
                CalendarDays,
                "appointments",
              ],
              [
                "Khách hàng",
                data.customers.length,
                "Góc nhìn 360°",
                Bookmark,
                "customers",
              ],
            ]
          : [
              [
                "Khách hàng tiềm năng",
                leads.length,
                "Trong phạm vi phụ trách",
                Users,
                "leads",
              ],
              [
                "Giá trị cơ hội",
                compactMoney(
                  opportunities
                    .filter((o) => openOpportunity(o))
                    .reduce((n, o) => n + o.amount, 0),
                ),
                "Tổng giá trị, chưa phải doanh thu",
                TrendingUp,
                "pipeline",
              ],
              [
                "Căn còn trống",
                data.properties.filter((p) => p.availability === "AVAILABLE")
                  .length,
                "Giỏ hàng toàn dự án demo",
                Building2,
                "inventory",
              ],
              [
                "Chờ phê duyệt",
                data.approvals.filter((a) => a.status === "PENDING").length,
                "Yêu cầu trong hệ thống demo",
                Clock,
                "reservations",
              ],
            ];
  const stages = buyer
    ? ["Đang giữ","Chờ thanh toán","Đã cọc","Hợp đồng","Đã ký","Đã kết thúc"]
    : funnel;
  return (
    <>
      <div className="dashboard-welcome">
        <div>
          <p className="eyebrow">YOUR PERSPECTIVE, TODAY</p>
          <h2>Chào {customerName?.split(" ").slice(-2).join(" ")}.</h2>
          <p>
            {buyer
              ? "Những lựa chọn và bước tiếp theo dành cho bạn."
              : "Một góc nhìn rõ hơn để bắt đầu ngày làm việc."}
          </p>
        </div>
        {data.preferences.widgets.includes("visits") && (buyer || can("crm","appointments")) && <div style={{ minWidth: 160 }}><small>Lịch hẹn sắp tới</small>
          <LuxurySelect
            ariaLabel="Khoảng thời gian dashboard cho lịch hẹn"
            value={String(days)}
            onChange={(v) => setDays(Number(v))}
            options={[
              { value: "7", label: "7 ngày tới" },
              { value: "30", label: "30 ngày tới" },
              { value: "90", label: "90 ngày tới" },
            ]}
          />
        </div>}
      </div>
      {useDemo.getState().sample?<div className="r5-liveops-banner"><strong>Live Ops · Dữ liệu riêng trong thẻ này</strong><button onClick={()=>useDemo.getState().switchDataset(false)}>Về dữ liệu chính</button></div>:data.reservations.length === 0 && (
        <div className="r5-liveops-banner" role="region" aria-label="Nạp dữ liệu vận hành mẫu">
          <div>
            <strong>Đang xem phiên khởi tạo trống</strong>
            <small>Mở bộ mẫu trong thẻ này. Dữ liệu chính vẫn được giữ nguyên.</small>
          </div>
          <button
            type="button"
            onClick={()=>{try{useDemo.getState().switchDataset(true)}catch(e){useDemo.getState().notify(String(e))}}}
          >
            Nạp Live Ops
          </button>
        </div>
      )}
      <RoleExecutiveDeck scope={scope} />
      {buyer && (
        <Link
          className="buyer-preview"
          href={
            data.favorites[0] ? `/properties/${data.favorites[0]}` : "/discover"
          }
        >
          <ArtImage
            src={
              data.properties.find((p) => p.id === data.favorites[0])?.image ||
              "/images/residence-exterior.svg"
            }
            projectId={
              data.properties.find((p) => p.id === data.favorites[0])
                ?.projectId || "stillwater"
            }
            alt="Phối cảnh không gian đang quan tâm"
            width={800}
            height={450}
            sizes="(max-width:700px) 100vw, 50vw"
          />
          <div>
            <p className="eyebrow">YOUR NEXT CHAPTER</p>
            <h3>
              {data.favorites.length
                ? "Một nơi chốn đang chờ bạn."
                : "Bắt đầu từ một góc nhìn."}
            </h3>
            <span>
              {data.favorites.length
                ? "Trở lại căn yêu thích"
                : "Khám phá bộ sưu tập"}{" "}
              ↗
            </span>
          </div>
        </Link>
      )}
      <div className="metric-grid">
        {metrics.map(([label, value, note, Icon, path]) => {
          const I = Icon as typeof Users;
          const targetScope: Scope =
            scope === "management"
              ? path === "inventory" || path === "reservations"
                ? "management"
                : "crm"
              : scope;
          const target =
            scope === "management" && path === "reservations"
              ? "approvals"
              : String(path);
          const href = `/${targetScope}/${target}` + (label==="Đề nghị chờ duyệt"?"?refund=requested":"");
          const content = (
            <>
              <small>
                {String(label)}
                <I size={16} />
              </small>
              <strong>{String(value)}</strong>
              <span>{String(note)}</span>
            </>
          );
          if (!can(targetScope, target))
            return (
              <div className="metric" key={String(label)}>
                {content}
              </div>
            );
          return (
            <Link className="metric" key={String(label)} href={href}>
              <small>
                {String(label)}
                <I size={16} />
              </small>
              <strong>{String(value)}</strong>
              <span>{String(note)}</span>
            </Link>
          );
        })}
      </div>
      <div className="dashboard-grid">
        <section
          className="panel"
          style={{
            display:
              data.preferences.widgets.includes("pipeline") &&
              (buyer || can("crm", "pipeline"))
                ? undefined
                : "none",
          }}
        >
          <div className="panel-header">
            <h2>
              {buyer ? "Hành trình lựa chọn" : "Tổng quan cơ hội kinh doanh"}
            </h2>
            <Link href={buyer ? "/buyer/reservations" : "/crm/pipeline"}>
              Xem chi tiết ↗
            </Link>
          </div>
          <div className="chart-bars">
            {stages.map((s) => {
              const n = buyer
                ? reservations.filter(r=>{
                  const group=["HOLD_CANCELLED","HOLD_EXPIRED","HOLD_CONFLICT"].includes(r.status)?5:r.status==="CONTRACT_COMPLETED"?4:r.status==="CONTRACT_PENDING"?3:r.status==="DEPOSIT_CONFIRMED"?2:r.status.startsWith("PAYMENT")?1:0;
                  return s===stages[group];
                }).length
                : opportunities.filter((o) => o.stage === s).length;
              return (
                <button
                  key={s}
                  style={{
                    height: `${Math.max(10, Math.min(95, n * 35 + 10))}%`,
                  }}
                  onClick={() =>
                    useDemo
                      .getState()
                      .notify(
                        `${s}: ${n} ${buyer ? "yêu cầu giữ căn" : "cơ hội"}. Mở chi tiết để thao tác.`,
                      )
                  }
                >
                  <span>{n}</span>
                  <small>{s}</small>
                </button>
              );
            })}
          </div>
          <p className="chart-legend">
            Số liệu tính từ dữ liệu demo hiện tại · Không phải kết quả kinh
            doanh thật.
          </p>
        </section>
        <section
          className="panel"
          style={{
            display:
              data.preferences.widgets.includes("visits") &&
              (buyer || can("crm", "appointments"))
                ? undefined
                : "none",
          }}
        >
          <div className="panel-header">
            <h2>Lịch hẹn sắp tới</h2>
            <Link href={`/${buyer ? "buyer" : "crm"}/appointments`}>
              Xem lịch ↗
            </Link>
          </div>
          {upcoming.map((a) => (
            <div className="activity-row" key={a.id}>
              <span className="activity-icon">
                <CalendarDays />
              </span>
              <div>
                <h3>Tham quan căn {a.propertyId}</h3>
                <p>
                  {dateTime(a.date)} · UTC+7
                  <br/><Link className="underlined-link" href={`/${buyer?"buyer":"crm"}/appointments?visit=${encodeURIComponent(a.id)}`}>Xem lịch {a.id} ↗</Link>
                  <br />
                  {data.customers.find((c) => c.id === a.customerId)?.name}
                </p>
              </div>
              <Badge>{a.status}</Badge>
            </div>
          ))}
          {!upcoming.length && (
            <Empty title="Chưa có lịch hẹn trong khoảng đã chọn" />
          )}
        </section>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>{buyer ? "Tiến trình giao dịch" : "Công việc cần chú ý"}</h2>
            {(buyer || can("crm", "tasks")) && (
              <Link href={`/${buyer ? "buyer/reservations" : "crm/tasks"}`}>
                Mở danh sách ↗
              </Link>
            )}
          </div>
          {buyer
            ? reservations.slice(0, 4).map((r) => (
                <div className="activity-row" key={r.id}>
                  <span className="activity-icon">
                    <Bookmark />
                  </span>
                  <div>
                    <h3>Căn {r.propertyId}</h3>
                    <p>{r.history.at(-1)?.text}</p>
                  </div>
                  <Badge>{r.status}</Badge>
                </div>
              ))
            : (() => {
                const openTasks = data.tasks.filter(
                  (t) =>
                    t.status !== "Hoàn thành" &&
                    (["admin", "manager"].includes(session?.role ?? "") ||
                      t.assignee === session?.id),
                );
                return openTasks.length ? (
                  openTasks.map((t) => (
                    <div className="activity-row" key={t.id}>
                      <span className="activity-icon">
                        <Clock />
                      </span>
                      <div>
                        <h3>{t.title}</h3>
                        <p>Hạn: {t.dueDate}</p>
                      </div>
                      <Badge>{t.priority}</Badge>
                    </div>
                  ))
                ) : (
                  <Empty title="Không còn công việc đang mở" />
                );
              })()}
          {buyer && !reservations.length && (
            <Empty title="Hành trình đang mở">
              <Link href="/discover" className="underlined-link">
                Khám phá bộ sưu tập
              </Link>
            </Empty>
          )}
        </section>
        <section
          className="panel"
          style={{
            display: data.preferences.widgets.includes("inventory")
              ? undefined
              : "none",
          }}
        >
          <div className="panel-header">
            <h2>Giỏ hàng theo dự án</h2>
            <Link href="/discover">Khám phá ↗</Link>
          </div>
          {data.projects.map((p) => (
            <div className="activity-row" key={p.id}>
              <span className="activity-icon">
                <Building2 />
              </span>
              <div>
                <h3>{p.name}</h3>
                <p>
                  {
                    data.properties.filter(
                      (x) =>
                        x.projectId === p.id && x.availability === "AVAILABLE",
                    ).length
                  }{" "}
                  căn còn trống · {p.location.split(" · ")[1]}
                </p>
              </div>
              <Link
                href={`/projects/${p.id}`}
                aria-label={`Xem dự án ${p.name}`}
                style={{ marginLeft: "auto" }}
              >
                <ArrowUpRight size={17} />
              </Link>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
