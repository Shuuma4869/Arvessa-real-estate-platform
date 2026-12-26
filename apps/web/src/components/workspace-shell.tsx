"use client";
import {council} from "@/lib/council";
import {CouncilBoard} from "@/features/council-board";
import {RoleExecutiveDeck} from "@/features/role-dashboards";
import "@/features/enterprise-ui.css";
import "@/features/council-board.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {statusNames} from "@/domain/reservation";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ChartNoAxesCombined,
  Building2,
  CalendarDays,
  Bookmark,
  Wallet,
  Files,
  ListTodo,
  Headphones,
  Megaphone,
  ChartColumn,
  Settings,
  ShieldCheck,
  Paintbrush,
  PanelLeftClose,
  Search,
  Bell,
  LogOut,
  ArrowUpRight,
  X,
  ChevronRight,
  Sun,
  Moon,
} from "lucide-react";
import { activeStaff } from "@/domain/staff";
import { useDemo } from "@/services/store";
import { Role, roles, roleNames, Scope } from "@/domain/types";
import {
  canApprove,canEnter,
  canModule,
  crmModules,
  managementModules,
  moduleNames,
} from "@/domain/permissions";
import { brand } from "@/lib/brand";
import { workspaceActivity } from "@/domain/workspace-activity";
import { sound } from "@/lib/sound";
import { SoundBar } from "./sound-bar";
import { BackButton } from "./back-button";
import { LuxurySelect } from "./luxury-select";
import { Modal, Loading, LinkButton, Timeline } from "./ui";
const icons: Record<string, typeof Users> = {
  dashboard: LayoutDashboard,
  leads: Users,
  customers: Users,
  pipeline: ChartNoAxesCombined,
  inventory: Building2,
  appointments: CalendarDays,
  reservations: Bookmark,
  payments: Wallet,
  contracts: Files,
  tasks: ListTodo,
  support: Headphones,
  marketing: Megaphone,
  reports: ChartColumn,
  personal: Settings,
  teams: Users,
  approvals: ShieldCheck,
  finance: Wallet,
  security: ShieldCheck,
  cms: Paintbrush,
  settings: Settings,
  properties: Building2,
  profile: Settings,
};
const buyerModules = [
  "dashboard",
  "properties",
  "appointments",
  "reservations",
  "payments",
  "contracts",
  "profile",
  "support",
];
export function WorkspaceShell({
  scope,
  children,
}: {
  scope: Scope;
  children: ReactNode;
}) {
  const { data, session, ready, login, logout, sample, switchDataset } = useDemo();
  const path = usePathname(),
    router = useRouter(),
    moduleKey = path.split("/")[2] || "dashboard";
  const [chooseRole,setChooseRole]=useState<Role>();
  const [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false),
    [search, setSearch] = useState(false),
    [notifications, setNotifications] = useState(false),
    [opsOpen, setOpsOpen] = useState(false),
    [q, setQ] = useState("");
  const { run, notify } = useDemo();
  const pendingApprovalsCount=data.approvals.filter(a=>a.status==="PENDING"&&session&&canApprove(session.role,a.kind)).length;
  const activeHoldsCount = data.reservations.filter((r) => (session?.role!=="buyer"||r.buyerId===session.id)&&["TEMPORARILY_HELD", "EXTENSION_REQUESTED", "PAYMENT_PENDING"].includes(r.status)).length;
  const activeTicketsCount=data.tickets.filter(t=>t.status!=="Đã giải quyết"&&session&&(session.role==="buyer"?t.customerId===session.id:canModule(session.role,"crm","support"))).length;
  const navCounts: Record<string, number> = {
    approvals: pendingApprovalsCount,
    reservations: activeHoldsCount,
    support: activeTicketsCount,
    payments:data.payments.filter(p=>(p.status==="VERIFICATION"||p.status==="REFUND_REQUESTED")&&(session?.role!=="buyer"||data.reservations.some(r=>r.id===p.reservationId&&r.buyerId===session.id))).length,
  };
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!mobile) return;
    const trigger = menuButton.current;
    const media = window.matchMedia("(max-width: 800px)");
    const fold = () => {
      if (!media.matches) setMobile(false);
    };
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobile(false);
    };
    closeButton.current?.focus();
    media.addEventListener("change", fold);
    window.addEventListener("keydown", dismiss);
    return () => {
      media.removeEventListener("change", fold);
      window.removeEventListener("keydown", dismiss);
      trigger?.focus();
    };
  }, [mobile]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setMobile(false);
        setSearch((s) => !s);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  if (!ready)
    return (
      <main id="main">
        <Loading />
      </main>
    );
  if (!session)
    return (
      <main id="main" className="error-page">
        <p className="eyebrow">DEMO SESSION</p>
        <h1>
          Không gian dành riêng
          <br />
          cho phiên đăng nhập.
        </h1>
        <p>
          Đăng nhập demo để tiếp tục. Dữ liệu trước đó vẫn được giữ trên trình
          duyệt.
        </p>
        <LinkButton href={`/sign-in?next=${encodeURIComponent(path)}`}>
          Đăng nhập demo
        </LinkButton>
      </main>
    );
  if (
    !canEnter(session.role, scope) ||
    !canModule(session.role, scope, moduleKey)
  )
    return (
      <main id="main" className="error-page">
        <ShieldCheck size={40} />
        <h1>Quyền truy cập giới hạn.</h1>
        <p>
          Vai trò {roleNames[session.role].toLowerCase()} không được mở khu vực
          này trong demo.
        </p>
        <LinkButton
          href={`/${session.role === "buyer" ? "buyer" : "crm"}/dashboard`}
        >
          Về không gian của tôi
        </LinkButton>
      </main>
    );
  const modules = (
    scope === "buyer"
      ? buyerModules
      : scope === "crm"
        ? crmModules
        : managementModules
  ).filter((m) => canModule(session.role, scope, m));
  const workspaceTitles: Record<Role, string> = {
    buyer: "BUYER PORTAL",
    sales: "SALES WORKSPACE",
    leader: "TEAM LEAD DESK",
    support: "CUSTOMER CARE",
    legal: "LEGAL & COMPLIANCE",
    finance: "FINANCE & TREASURY",
    manager: "EXECUTIVE CONSOLE",
    admin: "SYSTEM ADMIN",
    hr:"HR",
    platform: "PLATFORM OPS",
  };
  const workspaceBreadcrumbs: Record<Role, string> = {
    buyer: "Không gian của tôi",
    sales: "Sales Workspace",
    leader: "Team Lead Desk",
    support: "Customer Care",
    legal: "Pháp chế & Tuân thủ",
    finance: "Tài chính & Ngân quỹ",
    manager: "Điều hành cấp cao",
    admin: "Quản trị hệ thống",
    hr:"Nhân sự",
    platform: "Vận hành nền tảng",
  };
  const title =
    scope === "buyer"
      ? "BUYER PORTAL"
      : scope === "management"
        ? "MANAGEMENT CONSOLE"
        : workspaceTitles[session.role];
  const activity = notifications
    ? session.role==="hr"?[]:workspaceActivity(data, session).slice(0, 8)
    : [];
  const normalize = (value: string) =>
    value
      .trim()
      .toLocaleLowerCase("vi")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replaceAll("đ", "d");
  const query = normalize(q);
  const searchResults = modules.filter((m) =>
    normalize(moduleNames[m]).includes(query),
  );
  const properties = query && session.role!=="hr"&& (!council||session.role!=="platform")
    ? data.properties.filter((p) => normalize([p.id,p.name,data.projects.find(project=>project.id===p.projectId)?.name].join(" ")).includes(query)).slice(0, 5)
    : [];
  function switchRole(role:Role,id?:string) {
    if (!login(role,id)) return;
    setChooseRole(undefined);
    setNotifications(false);
    setSearch(false);
    setQ("");
    const area=role==="buyer"?"buyer":scope==="management" && canEnter(role,"management")?"management":"crm";
    router.push("/"+area+"/dashboard");
  }
  return (
    <div
      data-council={council || undefined}
      data-role={session.role}
      className={`workspace ${collapsed ? "collapsed" : ""} ${mobile ? "mobile-open" : ""}`}
    >
      {mobile && (
        <button
          className="workspace-scrim"
          aria-label="Đóng điều hướng"
          tabIndex={-1}
          onClick={() => setMobile(false)}
        />
      )}
      <aside
        id="workspace-navigation"
        className="workspace-sidebar"
        role={mobile ? "dialog" : undefined}
        aria-modal={mobile || undefined}
        aria-label={mobile ? "Điều hướng workspace" : undefined}
        onKeyDown={(event) => {
          if (!mobile || event.key !== "Tab") return;
          const items = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              "a[href], button",
            ),
          ).filter((el) => el.getClientRects().length);
          const first = items[0],
            last = items[items.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          }
          if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
      >
        <Link href="/" aria-label="ARVESSA — Trang chủ">
          <img
            src={
              collapsed
                ? "/brand/arvessa-mark-inverse.svg"
                : brand.inverse
            }
            className="logo"
            alt="ARVESSA"
            width="200"
            height="40"
          />
        </Link>
        <div className="actions">
          <span className="workspace-label">{title}</span>
          <button
            className="icon-button mobile-workspace-toggle"
            ref={closeButton}
            aria-label="Đóng menu"
            onClick={() => setMobile(false)}
          >
            <X size={18} />
          </button>
        </div>
        <nav aria-label="Điều hướng workspace">
          {modules.map((m, idx) => {
            const Icon = icons[m] || Settings;
            const badgeCount = navCounts[m] || 0;
            const sectionLabel =
              idx === 0
                ? "TỔNG QUAN"
                : m === "leads" || m === "properties"
                  ? "KHÁCH HÀNG & GIỎ HÀNG"
                  : m === "reservations"
                    ? "GIAO DỊCH"
                    : m === "payments" || m === "finance"
                      ? "TÀI CHÍNH & PHÁP LÝ"
                      : m === "teams" || (m === "security" && !modules.includes("teams"))
                        ? "QUẢN TRỊ HỆ THỐNG"
                        : null;
            return (
              <div key={m} className="nav-group-slot">
                {sectionLabel && !collapsed && (
                  <p className="nav-section-title" aria-hidden="true">
                    {sectionLabel}
                  </p>
                )}
                <Link
                  className={moduleKey === m ? "active" : ""}
                  aria-current={moduleKey === m ? "page" : undefined}
                  href={`/${scope}/${m}`}
                  onClick={() => {
                    setMobile(false);
                    sound("ui.tap");
                  }}
                  title={moduleNames[m]}
                >
                  <Icon />
                  <span className="nav-label">{moduleNames[m]}</span>
                  {badgeCount > 0 && (
                    <span className="nav-badge" aria-label={`${badgeCount} mục cần xử lý`}>
                      {badgeCount}
                    </span>
                  )}
                </Link>
              </div>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          {canEnter(session.role, "management") && (
            <Link
              href={
                scope === "management"
                  ? "/crm/dashboard"
                  : "/management/dashboard"
              }
            >
              <ShieldCheck size={16} />
              <span>
                {scope === "management"
                  ? workspaceBreadcrumbs[session.role]
                  : "Management Console"}
              </span>
            </Link>
          )}
          <Link href="/">
            <ArrowUpRight size={16} />
            <span>Website ARVESSA</span>
          </Link>
          <p className="fine-print nav-label" style={{ paddingInline: 14 }}>
            Dữ liệu mô phỏng.
            <br />
            Chưa có bảo mật server-side.
          </p>
        </div>
      </aside>
      <div className="workspace-content" inert={mobile || undefined}>
        <header className="workspace-topbar">
          <div className="actions">
            <button
              className="icon-button"
              ref={menuButton}
              aria-controls="workspace-navigation"
              aria-label="Thu gọn hoặc mở menu"
              onClick={() => {
                if (window.innerWidth < 801) setMobile(!mobile);
                else setCollapsed(!collapsed);
              }}
            >
              <PanelLeftClose size={18} />
            </button>
            <button className="search-trigger" aria-label="Tìm trong không gian… ⌘ K" onClick={() => setSearch(true)}>
              <Search size={17} />
              <span>Tìm trong không gian…</span>
              <kbd>⌘ K</kbd>
            </button>
          </div>
          <div className="actions">
            <SoundBar
              compact
              tone={data.preferences.theme === "dark" ? "dark" : "light"}
            />
            <button
              type="button"
              className="icon-button"
              aria-label={data.preferences.theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
              title={data.preferences.theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
              onClick={() => {
                const next = data.preferences.theme === "dark" ? "light" : "dark";
                sound("ui.toggle");
                void run({ type: "preferences", values: { theme: next } });
              }}
            >
              {data.preferences.theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              className="ops-trigger"
              aria-expanded={opsOpen}
              onClick={() => {
                setOpsOpen((v) => !v);
                sound("ui.tap");
              }}
              title="Điều khiển kịch bản vận hành & đồng hồ mô phỏng"
            >
              <span>{data.demoClock?.preset && data.demoClock.preset !== "realtime" ? data.demoClock.label : "Mô phỏng"}</span>
            </button>
            <div className="ws-role-select-wrap">
              <LuxurySelect
                ariaLabel="Chuyển vai trò demo"
                size="sm"
                value={session.role}
                onChange={(val) => {
                  const role = val as Role;
                  sound("selection");
                  if(role!=="buyer" && !activeStaff(data.employees,role).some(e=>e.id==="staff-"+role)){
                    setChooseRole(role);
                    return;
                  }
                  switchRole(role);
                }}
                options={roles.map((r) => ({ value: r, label: roleNames[r] }))}
              />
            </div>
            <button
              className="icon-button"
              aria-label="Thông báo"
              onClick={() => setNotifications(true)}
            >
              <Bell size={18} />
              {((session.role==="hr"?0:pendingApprovalsCount + activeTicketsCount)) > 0 && (
                <span className="bell-dot" aria-hidden="true" />
              )}
            </button>
            <div className="user-avatar" title={session.name}>
              {session.name
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")}
            </div>
            <button
              className="icon-button"
              aria-label="Đăng xuất demo"
              onClick={() => {
                logout();
                router.push("/sign-in");
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>
        <main id="main" className="workspace-main">
          <div className="workspace-breadcrumb">
            {moduleKey !== "dashboard" && (
              <BackButton
                href={`/${scope}/dashboard`}
                tone="light"
                label="Tổng quan"
                className="ws-back-chip"
              />
            )}
            <span>ARVESSA</span>
            <ChevronRight size={12} />
            <span>
              {scope === "management"
                ? "Management Console"
                : workspaceBreadcrumbs[session.role]}
            </span>
            <ChevronRight size={12} />
            <span>{moduleNames[moduleKey]}</span>
          </div>
          <div className="workspace-heading">
            <div>
              <h1>{moduleNames[moduleKey]}</h1>
            </div>
            <div className="workspace-heading-meta">
              {session.role === "platform" && sample && (
                <button
                  type="button"
                  className="button secondary ws-dataset-reset"
                  onClick={() => void switchDataset(false)}
                >
                  Về dữ liệu chính
                </button>
              )}
              <span className="role-identity-pill">{roleNames[session.role]}</span>
              <span className="demo-label">
                {session.role === "buyer"
                  ? "CỔNG KHÁCH HÀNG"
                  : data.rehearsal
                    ? data.rehearsal
                    : "DỮ LIỆU MÔ PHỎNG VẬN HÀNH"}
              </span>
            </div>
          </div>
          {opsOpen && (
            <div className="ops-panel" role="region" aria-label="Bảng điều khiển kịch bản vận hành và đồng hồ mô phỏng">
              <div>
                <small>Đồng hồ hệ thống mô phỏng</small>
                <div className="ops-pills">
                  {([
                    ["realtime", "Thời gian thực"],
                    ["hold-expired", "+16 phút"],
                    ["sla-overdue", "+25 giờ"],
                    ["law-2027", "02/07/2027"],
                  ] as const).map(([preset, label]) => (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={(data.demoClock?.preset ?? "realtime") === preset}
                      onClick={() => {
                        void run({ type: "clock", preset }).catch((e) =>
                          notify(e instanceof Error ? e.message : "Không đổi được đồng hồ."),
                        );
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {session.role === "admin" && (
                <div>
                  <small>Nạp bộ dữ liệu vận hành mẫu</small>
                  <div className="ops-pills">
                    <button
                      type="button"
                      onClick={() => {
                        try{useDemo.getState().switchDataset(true);setOpsOpen(false)}catch(e){notify(String(e))}
                      }}
                    >
                      Vận hành đầy đủ (Live Ops)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if(window.confirm("Xóa thay đổi trong "+(useDemo.getState().sample?"bản mẫu của thẻ này":"dữ liệu chính của các thẻ cùng trình duyệt")+" và khôi phục dữ liệu ban đầu?"))void run({ type:"reset",confirmed:true }).then(()=>setOpsOpen(false)).catch(e=>notify(e.message));
                      }}
                    >
                      Khôi phục gốc
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          {moduleKey==="dashboard"&&session.role==="sales"&&<div className="actions sales-shortcuts"><Link className="button" href="/crm/leads?create=1">Tạo khách tiềm năng</Link><Link className="button secondary" href="/crm/tasks">Việc của tôi · {data.tasks.filter(t=>t.assignee===session.id&&t.status!=="Hoàn thành").length}</Link></div>}
          {council&&session.role==="platform"&&moduleKey==="dashboard"&&<RoleExecutiveDeck scope={scope}/>}
          {council&&(moduleKey==="dashboard"||moduleKey==="profile"||session.role==="platform")&&<CouncilBoard module={moduleKey} key={session.id+moduleKey}/>}
          {(!council||session.role!=="platform")&&<div key={session.id} style={{display:"contents"}}>{children}</div>}
        </main>
      </div>
      {chooseRole && <Modal title={"Chọn nhân viên · "+roleNames[chooseRole]} onClose={()=>setChooseRole(undefined)}>
        <div className="actions">
          {!activeStaff(data.employees,chooseRole).length && <p>Không có nhân viên hoạt động. Đóng để tiếp tục phiên hiện tại.</p>}
          {activeStaff(data.employees,chooseRole).map(person=><button className="button" key={person.id} onClick={()=>switchRole(chooseRole,person.id)}>{person.name} · {person.team}</button>)}
        </div>
      </Modal>}
      {search && (
        <Modal title="Tìm trong không gian" onClose={() => setSearch(false)}>
          <label className="search-field" style={{ marginBottom: 20 }}>
            <Search size={20} />
            <input
              autoFocus
              aria-label="Tìm chức năng hoặc mã căn"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tên chức năng hoặc mã căn…"
            />
          </label>
          <div className="command-results">
            {searchResults.map((m) => (
              <Link
                key={m}
                href={`/${scope}/${m}`}
                onClick={() => setSearch(false)}
              >
                {moduleNames[m]}
              </Link>
            ))}
            {properties.map((p) => (
              <Link
                key={p.id}
                href={`/properties/${p.id}`}
                onClick={() => setSearch(false)}
              >
                <span>{p.name} · {p.area} m²</span>
                <small>{statusNames[p.availability]}</small>
              </Link>
            ))}
            {!properties.length && !searchResults.length && (
              <p role="status">Chưa tìm thấy kết quả cho “{q.trim()}”.</p>
            )}
          </div>
        </Modal>
      )}
      {notifications && (
        <Modal title="Thông báo demo" onClose={() => setNotifications(false)}>
          {data.preferences.notifications ? (
            activity.length ? (
              <Timeline events={activity} />
            ) : (
              <p>Chưa có hoạt động mới trong phiên demo.</p>
            )
          ) : (
            <p>Bạn đã tắt thông báo trong tùy chọn.</p>
          )}
        </Modal>
      )}
    </div>
  );
}
