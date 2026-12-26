"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  ShieldCheck,
  Building2,
  Sparkles,
  UserCheck,
  Briefcase,
  Users,
  Headphones,
  Scale,
  Wallet,
  TrendingUp,
  Settings,
  Server,
  ArrowUpRight,
} from "lucide-react";
import { z } from "zod";
import { activeStaff } from "@/domain/staff";
import { roles, Role, roleNames } from "@/domain/types";
import { useDemo } from "@/services/store";
import { brand } from "@/lib/brand";
import { sound } from "@/lib/sound";
import { Button, Field } from "@/components/ui";
import "@/features/enterprise-ui.css";
import { BackButton } from "@/components/back-button";
import { LuxurySelect } from "@/components/luxury-select";

const roleEmails: Record<Role, string> = {
  buyer: "minhanh@example.test",
  sales: "sales.demo@example.test",
  leader: "leader.demo@example.test",
  support: "support.demo@example.test",
  legal: "legal.demo@example.test",
  finance: "finance.demo@example.test",
  manager: "manager.demo@example.test",
  admin: "admin.demo@example.test",
  hr:"hr.demo@example.test",
  platform: "platform.demo@example.test",
};

const roleTags: Record<Role, string> = {
  buyer: "Cổng khách hàng",
  sales: "Kinh doanh",
  leader: "Điều phối nhóm",
  support: "CSKH & SLA",
  legal: "Pháp chế & PDPL",
  finance: "Tài chính Q-04",
  manager: "Ban điều hành",
  admin: "Quản trị hệ thống",
  hr:"Hồ sơ nhân sự",
  platform: "Nền tảng đa tenant",
};

const roleIcons: Record<Role, typeof Users> = {
  buyer: UserCheck,
  sales: Briefcase,
  leader: Users,
  support: Headphones,
  legal: Scale,
  finance: Wallet,
  manager: TrendingUp,
  admin: Settings,
  hr:UserCheck,
  platform: Server,
};

const roleSummary: Record<Role, string> = {
  buyer: "Tiến trình 7 bước, đặt cọc, tiến độ 4 đợt, bàn giao & quyền dữ liệu PDPL.",
  sales: "Quản lý lead, Kanban cơ hội, bảng hàng tháp, dự tính hoa hồng & lịch xem.",
  leader: "Phân bổ lịch hẹn, bảng xếp hạng đội ngũ, giám sát SLA & chuyển giao hồ sơ.",
  support: "Hàng đợi hỗ trợ theo SLA, hội thoại bảo mật & danh sách tồn tại bàn giao.",
  legal: "Rà soát Luật 29/2023 & 48/2026, diff hợp đồng, maker-checker & DSR PDPL.",
  finance: "Đối soát dòng tiền, quỹ số dư chung Q-04, sổ cái bất biến & hoa hồng 60/40.",
  manager: "KPI đa dự án, biểu đồ tồn kho & hấp thụ, phê duyệt & báo cáo điều hành.",
  admin: "Ma trận RBAC 10 vai trò, phiên bản CMS, Live Ops & đồng hồ mô phỏng.",
  hr:"Phòng ban, điều chuyển chi nhánh và bàn giao hồ sơ.",
  platform: "Kiến trúc đa tổ chức, Sandbox 02, API health trực tiếp & hỗ trợ 15 phút.",
};

const titles: Record<string, string> = {
  "sign-in": "Cổng đăng nhập ARVESSA",
  "sign-up": "Tạo tài khoản demo",
  "forgot-password": "Khôi phục quyền truy cập",
  "reset-password": "Thiết lập mật khẩu mới",
  verify: "Xác minh phiên demo",
};

export default function AuthScreen({ mode }: { mode: string }) {
  const router = useRouter(),
    params = useSearchParams();
  const sample=useDemo(s=>s.sample);
  const login = useDemo((s) => s.login);
  const run = useDemo((s) => s.run);
  const [role, setRole] = useState<Role>("buyer"),
    [visible, setVisible] = useState(false),
    [password, setPassword] = useState(""),
    [email, setEmail] = useState("minhanh@example.test"),
    [name, setName] = useState("Minh Anh"),
    [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);

  const employees = useDemo(s=>s.data.employees);
  const [selected, selectStaff] = useState("");
  const staff = activeStaff(employees,role);
  const staffId = selected || (staff.find(e=>e.id==="staff-"+role)?.id ?? "");
  const enter = (sampleStart=false) => {
    const employeeId = sampleStart ? "staff-"+role : staffId;
    if (!login(role,employeeId)) throw Error("Hãy chọn một nhân viên đang hoạt động hoặc đổi vai. Phiên trước vẫn được giữ nếu còn hợp lệ.");
  };
  const nextPage = params.get("next") ?? "";
  const targetId = nextPage.startsWith("/appointments?")
    ? new URLSearchParams(nextPage.slice(nextPage.indexOf("?"))).get("property")
    : null;
  const destination = useDemo((state) =>
    state.data.properties.find((p) => p.id === targetId),
  );
  const strength = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^\w]/.test(password),
  ].filter(Boolean).length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (mode !== "verify") {
        z.email("Email không hợp lệ.").parse(email);
        if (
          ["sign-up", "reset-password"].includes(mode) &&
          !(
            password.length >= 8 &&
            /[A-Z]/.test(password) &&
            /[0-9]/.test(password)
          )
        )
          throw new Error("Mật khẩu demo cần ít nhất 8 ký tự, chữ hoa và số.");
        if (mode === "sign-in" && password && password.length < 8)
          throw new Error("Nếu nhập mật khẩu demo, hãy dùng ít nhất 8 ký tự.");
      } else if (code !== "246810")
        throw new Error("Mã demo chưa đúng. Dùng 246810.");
      setBusy(true);
      await new Promise((r) => setTimeout(r, 200));
      if (mode === "forgot-password") {
        router.push("/reset-password");
        return;
      }
      if (["sign-up", "reset-password"].includes(mode)) {
        if (mode === "sign-up")
          sessionStorage.setItem(
            "arvessa.signup.v1",
            JSON.stringify({ name: name.trim(), email }),
          );
        else sessionStorage.removeItem("arvessa.signup.v1");
        router.push("/verify");
        return;
      }
      enter();
      sound("success");
      if (mode === "verify") {
        const draft = sessionStorage.getItem("arvessa.signup.v1");
        if (draft) {
          const profile = z
            .object({ name: z.string().min(1), email: z.email() })
            .parse(JSON.parse(draft));
          await run({
            type: "save",
            entity: "customers",
            values: { id: "buyer-demo", ...profile },
          });
          sessionStorage.removeItem("arvessa.signup.v1");
        }
      }
      const next = params.get("next");
      router.push(
        next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
          ? next
          : role === "buyer"
            ? "/buyer/dashboard"
            : "/crm/dashboard",
      );
    } catch (e) {
      sound("action.error");
      setError(
        e instanceof z.ZodError
          ? e.issues[0].message
          : e instanceof Error
            ? e.message
            : "Không thể tiếp tục.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main id="main" className="auth-stage-r4">
      <img
        src="/images/signature/stillwater-arrival.webp"
        alt=""
        aria-hidden="true"
        className="auth-stage-bg"
      />
      <div className="auth-stage-scrim" aria-hidden="true" />

      <div className="auth-top-bar">
        <BackButton href="/" tone="dark" label="Trang chủ" />
        <Link href="/" aria-label="ARVESSA — Trang chủ">
          <img
            src={brand.inverse}
            className="auth-top-logo"
            alt="ARVESSA"
            width="180"
            height="34"
          />
        </Link>
      </div>

      <div className="auth-portal-grid">
        {/* Left Smoked-Glass Showcase Panel */}
        <aside className="auth-showcase-glass">
          <p className="auth-kicker">THE STILLWATER · ENTERPRISE PORTAL</p>
          <h1>
            Một không gian riêng.
            <br />
            <em>Một chuẩn mực điều hành.</em>
          </h1>
          <p className="auth-showcase-copy">
            Truy cập trọn vẹn hệ sinh thái bất động sản cao cấp từ cổng khách hàng, không gian
            trưng bày 3D/360° đến bảng điều hành 10 vai trò tuân thủ kiểm toán doanh nghiệp.
          </p>

          <div className="auth-telemetry-strip" aria-label="Thông số hệ thống mô phỏng">
            <div>
              <Building2 size={16} />
              <strong>84</strong>
              <span>Căn hộ mẫu</span>
            </div>
            <div>
              <ShieldCheck size={16} />
              <strong>{roles.length}</strong>
              <span>Vai trò RBAC</span>
            </div>
            <div>
              <Sparkles size={16} />
              <strong>360°</strong>
              <span>Showroom 3D</span>
            </div>
          </div>

          <div className="auth-quick-preview-links">
            <Link href="/showroom">
              Mở Showroom 3D <ArrowUpRight size={14} />
            </Link>
            <Link href="/explorer?mode=aerial">
              Tổng mặt bằng <ArrowUpRight size={14} />
            </Link>
          </div>
        </aside>

        {/* Right Pure Alabaster Frosted Glass Auth Card */}
        <section className="auth-card-glass">
          <div className="auth-card-head">
            <small>XÁC THỰC MÔ PHỎNG · {roleTags[role].toUpperCase()}</small>
            <h2>{titles[mode]}</h2>
          </div>

          {destination && (
            <p role="status" className="auth-destination-note">
              Tiếp tục đặt lịch xem căn <strong>{destination.id}</strong> sau khi đăng nhập.
            </p>
          )}

          <form className="form-stack" onSubmit={submit}>
            {mode === "sign-up" && (
              <Field label="Tên hiển thị demo">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="off"
                />
              </Field>
            )}
            {mode !== "verify" && (
              <Field label="Email demo">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="off"
                />
              </Field>
            )}
            {["sign-in", "sign-up", "reset-password"].includes(mode) && (
              <Field
                label={
                  mode === "sign-in"
                    ? "Mật khẩu demo (có thể bỏ trống)"
                    : "Mật khẩu mô phỏng"
                }
              >
                <div className="password-field">
                  <input
                    type={visible ? "text" : "password"}
                    required={mode !== "sign-in"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {mode !== "sign-in" && (
                  <>
                    <div className="password-strength">
                      <span style={{ width: `${strength * 25}%` }} />
                    </div>
                    <small>
                      Độ mạnh: {strength}/4 · Mật khẩu chỉ ở bộ nhớ biểu mẫu, không được lưu.
                    </small>
                  </>
                )}
              </Field>
            )}
            {mode === "verify" && (
              <Field
                label="Mã xác minh demo"
                hint="Mã cố định cho trình diễn: 246810"
              >
                <input
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </Field>
            )}
            {mode === "sign-in" && (
              <>
                <div className="auth-select-field">
                  <span className="auth-field-caption">Vai trò trình diễn</span>
                  <LuxurySelect
                    ariaLabel="Vai trò trình diễn"
                    value={role}
                    onChange={(val) => {
                      const next = val as Role;
                      selectStaff(""); setError(""); setRole(next);
                      setEmail(roleEmails[next]);
                    }}
                    options={roles.map((r) => ({
                      value: r,
                      label: roleNames[r],
                      hint: roleTags[r],
                    }))}
                  />
                </div>

                {role !== "buyer" && <label className="auth-select-field">
                  <span className="auth-field-caption">Nhân viên đăng nhập</span>
                  <select value={staffId} onChange={e=>{selectStaff(e.target.value);setError("")}}>
                    <option value="">{staff.length ? "Chọn nhân viên" : "Chưa có nhân viên hoạt động"}</option>
                    {staff.map(e=><option key={e.id} value={e.id}>{e.name} · {e.branch || e.team}</option>)}
                  </select>
                </label>}
                <div className="auth-role-grid-box" role="status">
                  <p className="auth-role-desc">
                    <strong>{roleNames[role]}:</strong> {roleSummary[role]}
                  </p>
                  <div className="auth-persona-grid" aria-label="Chọn nhanh vai trò">
                    {roles.map((r) => {
                      const Icon = roleIcons[r];
                      const active = role === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          className={`auth-persona-card ${active ? "is-active" : ""}`}
                          aria-pressed={active}
                          onClick={() => {
                            selectStaff(""); setError(""); setRole(r);
                            setEmail(roleEmails[r]);
                            sound("selection");
                          }}
                        >
                          <Icon size={15} />
                          <span>
                            <strong>{roleNames[r]}</strong>
                            <small>{roleTags[r]}</small>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy} className="auth-submit-btn">
              {busy
                ? "Đang khởi tạo không gian…"
                : mode === "sign-in"
                  ? "Vào không gian demo"
                  : mode === "forgot-password"
                    ? "Mở quy trình đặt lại demo"
                    : mode === "verify"
                      ? "Xác minh và tiếp tục"
                      : "Tiếp tục"}
            </Button>
            {mode === "sign-in" && (
              <button
                type="button"
                className="auth-liveops-btn"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    if(!await useDemo.getState().switchDataset(true)) throw Error("Không thể mở bộ mẫu. Vui lòng thử lại.");
                    selectStaff("");
                    enter(!sample);
                    router.push(
                      role === "buyer" ? "/buyer/dashboard" : "/crm/dashboard",
                    );
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Không thể khởi tạo dữ liệu.");
                    setBusy(false);
                  }
                }}
              >
                {sample?"Tiếp tục Live Ops":"Vào với dữ liệu Doanh nghiệp đầy đủ (Live Ops) · Riêng thẻ này"}
              </button>
            )}
          {sample && mode==="sign-in"&&<button type="button" className="auth-liveops-btn" onClick={()=>useDemo.getState().switchDataset(false)}>Về dữ liệu chính</button>}
          </form>

          <div className="auth-links">
            <Link href={mode === "sign-in" ? "/sign-up" : "/sign-in"}>
              {mode === "sign-in" ? "Tạo tài khoản demo" : "Về đăng nhập"}
            </Link>
            <Link href="/forgot-password">Quên mật khẩu?</Link>
          </div>
          <p className="auth-footnote">
            Phiên demo cục bộ (60 phút) · Không nhập mật khẩu thật · Không gửi email/SMS.
          </p>
        </section>
      </div>
    </main>
  );
}
