"use client";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ArrowUpRight, Search, Wrench } from "lucide-react";
import { z } from "zod";
import { activeStaff } from "@/domain/staff";
import {
  businessRoles,
  roleCatalog,
  Role,
  roleNames,
} from "@/domain/types";
import { useDemo } from "@/services/store";
import { brand } from "@/lib/brand";
import { sound } from "@/lib/sound";
import { Button, Field } from "@/components/ui";
import "@/features/enterprise-ui.css";
import { BackButton } from "@/components/back-button";

const emailForRole = (r: Role) =>
  r === "buyer" ? "minhanh@example.test" : `${r.replaceAll("_", ".")}.demo@example.test`;

const titles: Record<string, string> = {
  "sign-in": "Đăng nhập ARVESSA",
  "sign-up": "Tạo tài khoản khách hàng",
  "forgot-password": "Khôi phục mật khẩu",
  "reset-password": "Đặt lại mật khẩu mới",
  verify: "Xác minh phiên",
};

type PortalTab = "customer" | "staff" | "demo";

const ROLE_GROUPS: Array<{ label: string; items: Role[] }> = [
  { label: "Điều hành", items: ["executive", "manager"] },
  { label: "Kinh doanh", items: ["leader", "sales"] },
  { label: "Tăng trưởng & CRM", items: ["marketing", "crm_coordinator"] },
  { label: "Sản phẩm & Vận hành", items: ["product_pricing", "sales_admin"] },
  { label: "Kênh đối tác", items: ["channel_manager", "agency"] },
  { label: "Pháp lý & Tài chính", items: ["legal", "finance", "finance_controller"] },
  { label: "Dịch vụ & Nội bộ", items: ["support", "hr", "admin"] },
  { label: "Khách hàng", items: ["buyer"] },
];

export default function AuthScreen({ mode }: { mode: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const sample = useDemo((s) => s.sample);
  const login = useDemo((s) => s.login);
  const run = useDemo((s) => s.run);
  const employees = useDemo((s) => s.data.employees);

  const [tab, setTab] = useState<PortalTab>("customer");
  const [role, setRole] = useState<Role>("buyer");
  const [roleQuery, setRoleQuery] = useState("");
  const [selected, selectStaff] = useState("");
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("minhanh@example.test");
  const [name, setName] = useState("Minh Anh");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const staff = activeStaff(employees, role);
  const defaultStaff = staff.find((e) => e.id === `staff-${role}`)?.id ?? "";
  const staffId = selected || defaultStaff;
  const meta = roleCatalog[role];

  const selectRole = (next: Role) => {
    setRole(next);
    selectStaff("");
    setError("");
    setEmail(emailForRole(next));
  };

  const enter = (sampleStart = false) => {
    const employeeId = sampleStart ? undefined : staffId || undefined;
    if (!sampleStart && role !== "buyer" && !employeeId) {
      throw Error(
        "Vui lòng chọn một nhân viên đang hoạt động trước khi vào không gian này.",
      );
    }
    if (!login(role, employeeId)) {
      throw Error(
        "Hãy chọn một nhân viên đang hoạt động hoặc đổi vai. Phiên trước vẫn được giữ nếu còn hợp lệ.",
      );
    }
  };

  const nextPage = params.get("next") ?? "";
  const targetId = nextPage.startsWith("/appointments?")
    ? new URLSearchParams(nextPage.slice(nextPage.indexOf("?"))).get("property")
    : null;
  const destination = useDemo((state) =>
    state.data.properties.find((p) => p.id === targetId),
  );

  const filteredGroups = useMemo(() => {
    const q = roleQuery.trim().toLocaleLowerCase("vi");
    if (!q) return ROLE_GROUPS;
    return ROLE_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((r) => {
        const m = roleCatalog[r];
        return `${m.code} ${m.name} ${m.mission} ${g.label}`
          .toLocaleLowerCase("vi")
          .includes(q);
      }),
    })).filter((g) => g.items.length > 0);
  }, [roleQuery]);

  const strength = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^\w]/.test(password),
  ].filter(Boolean).length;

  const destinationRoute = (targetRole: Role) => {
    const next = params.get("next");
    if (next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) {
      return next;
    }
    if (targetRole === "buyer") return "/buyer/dashboard";
    if (targetRole === "executive" || targetRole === "platform") return "/management/dashboard";
    return "/crm/dashboard";
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (mode !== "verify") {
        z.email("Email không hợp lệ.").parse(email);
        if (
          ["sign-up", "reset-password"].includes(mode) &&
          !(password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password))
        ) {
          throw new Error("Mật khẩu cần ít nhất 8 ký tự, chữ hoa và số.");
        }
        if (mode === "sign-in" && password && password.length < 8) {
          throw new Error("Nếu nhập mật khẩu, hãy dùng ít nhất 8 ký tự.");
        }
      } else if (code !== "246810") {
        throw new Error("Mã demo chưa đúng. Mã mẫu là 246810.");
      }
      setBusy(true);
      await new Promise((r) => setTimeout(r, 150));
      if (mode === "forgot-password") {
        router.push("/reset-password");
        return;
      }
      if (["sign-up", "reset-password"].includes(mode)) {
        if (mode === "sign-up") {
          sessionStorage.setItem(
            "arvessa.signup.v1",
            JSON.stringify({ name: name.trim(), email }),
          );
        } else {
          sessionStorage.removeItem("arvessa.signup.v1");
        }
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
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      router.push(destinationRoute(role));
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
    <main id="main" className="auth-stage-r4 auth-twenty-stage">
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
            width="168"
            height="32"
          />
        </Link>
      </div>

      <div className="auth-portal-grid auth-mobile-form-first">
        {/* Form Card FIRST in DOM and visually first on mobile (email & submit immediately above 844px fold) */}
        <section className="auth-card-glass auth-form-primary">
          <div className="auth-card-head">
            <small>ARVESSA · {meta.code} · {meta.shortName.toUpperCase()}</small>
            <h1>{titles[mode]}</h1>
          </div>

          {mode === "sign-in" && (
            <div className="auth-entry-tabs" role="tablist" aria-label="Cổng đăng nhập">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "customer"}
                onClick={() => {
                  setTab("customer");
                  selectRole("buyer");
                }}
              >
                Khách hàng
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "staff"}
                onClick={() => {
                  setTab("staff");
                  if (role === "buyer" || role === "platform") selectRole("sales");
                }}
              >
                Nhân viên &amp; Đối tác
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "demo"}
                onClick={() => setTab("demo")}
              >
                Trải nghiệm 17 vai
              </button>
            </div>
          )}

          {destination && (
            <p role="status" className="auth-destination-note">
              Tiếp tục đặt lịch xem căn <strong>{destination.id}</strong> sau khi đăng nhập.
            </p>
          )}

          <form className="form-stack auth-compact-form" onSubmit={submit}>
            {mode === "sign-up" && (
              <Field label="Họ và tên">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="off"
                />
              </Field>
            )}
            {mode !== "verify" && (
              <Field label="Email đăng nhập">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                />
              </Field>
            )}
            {["sign-in", "sign-up", "reset-password"].includes(mode) && (
              <Field
                label={
                  mode === "sign-in"
                    ? "Mật khẩu (để trống trong chế độ mô phỏng)"
                    : "Mật khẩu"
                }
              >
                <div className="password-field">
                  <input
                    aria-label="Mật khẩu"
                    type={visible ? "text" : "password"}
                    required={mode !== "sign-in"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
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
                    <small>Độ mạnh: {strength}/4 · Chỉ lưu tạm trong phiên mô phỏng.</small>
                  </>
                )}
              </Field>
            )}
            {mode === "verify" && (
              <Field label="Mã xác minh" hint="Mã trình diễn: 246810">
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
                <label className="auth-select-field">
                  <span className="auth-field-caption">Vai trò trình diễn</span>
                  <select
                    aria-label="Vai trò trình diễn"
                    value={role}
                    onChange={(e) => {
                      const next = e.target.value as Role;
                      selectRole(next);
                      if (next === "buyer") setTab("customer");
                      else if (tab === "customer") setTab("staff");
                    }}
                  >
                    {ROLE_GROUPS.map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.items.map((r) => (
                          <option key={r} value={r}>
                            {roleCatalog[r].code} · {roleNames[r]}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <optgroup label="Kỹ thuật nền tảng">
                      <option value="platform">
                        TECH · {roleNames.platform}
                      </option>
                    </optgroup>
                  </select>
                </label>

                {role !== "buyer" && staff.length > 0 && (staff.length > 1 || !defaultStaff) && (
                  <label className="auth-select-field">
                    <span className="auth-field-caption">Nhân viên đăng nhập</span>
                    <select
                      aria-label="Nhân viên đăng nhập"
                      value={staffId}
                      onChange={(e) => {
                        selectStaff(e.target.value);
                        setError("");
                      }}
                    >
                      {!defaultStaff && <option value="">Chọn một nhân viên…</option>}
                      {staff.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} · {e.title || e.team} ({e.branch || "Trụ sở"})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <p className="auth-mission-line">
                  <strong>{meta.code} · {meta.name}:</strong> {meta.mission}
                </p>
              </>
            )}

            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}

            <Button type="submit" disabled={busy} className="auth-submit-btn">
              {busy
                ? "Đang mở không gian…"
                : mode === "sign-in"
                  ? "Vào không gian demo"
                  : mode === "forgot-password"
                    ? "Tiếp tục đặt lại mật khẩu"
                    : mode === "verify"
                      ? "Xác minh và tiếp tục"
                      : "Tiếp tục"}
            </Button>

            {mode === "sign-in" && tab === "demo" && (
              <div className="auth-demo-directory" aria-label="Chọn nhanh trong 17 vai trò doanh nghiệp">
                <label className="auth-role-search">
                  <Search size={14} />
                  <input
                    type="search"
                    value={roleQuery}
                    onChange={(e) => setRoleQuery(e.target.value)}
                    placeholder="Tìm nhanh vai trò (vd: kế toán, pháp chế, đại lý)…"
                  />
                </label>
                <div className="auth-role-groups">
                  {filteredGroups.map((group) => (
                    <div key={group.label} className="auth-role-group">
                      <small>{group.label}</small>
                      <div className="auth-role-chips">
                        {group.items.map((r) => {
                          const item = roleCatalog[r];
                          const active = role === r;
                          return (
                            <button
                              key={r}
                              type="button"
                              aria-pressed={active}
                              className={active ? "is-active" : ""}
                              onClick={() => {
                                selectRole(r);
                                sound("selection");
                              }}
                            >
                              <b>{item.code}</b>
                              <span>{item.shortName}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mode === "sign-in" && (
              <div className="auth-secondary-actions">
                <button
                  type="button"
                  className="auth-liveops-btn"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError("");
                    try {
                      if (!(await useDemo.getState().switchDataset(true))) {
                        throw Error("Không thể nạp bộ tình huống mẫu. Vui lòng thử lại.");
                      }
                      selectStaff("");
                      enter(!sample);
                      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                      router.push(destinationRoute(role));
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : "Không thể khởi tạo dữ liệu.",
                      );
                      setBusy(false);
                    }
                  }}
                >
                  {sample
                    ? "Tiếp tục bộ tình huống đầy đủ"
                    : "Mở kèm bộ tình huống giao dịch mẫu (riêng thẻ này)"}
                </button>
                {sample && (
                  <button
                    type="button"
                    className="auth-liveops-btn"
                    onClick={() => void useDemo.getState().switchDataset(false)}
                  >
                    Trở về dữ liệu chính
                  </button>
                )}
              </div>
            )}
          </form>

          <div className="auth-links">
            <Link href={mode === "sign-in" ? "/sign-up" : "/sign-in"}>
              {mode === "sign-in" ? "Tạo tài khoản khách hàng" : "Quay lại đăng nhập"}
            </Link>
            <Link href="/forgot-password">Quên mật khẩu?</Link>
          </div>

          {mode === "sign-in" && (
            <div className="auth-tech-entry">
              <button
                type="button"
                onClick={() => {
                  selectRole("platform");
                  setTab("staff");
                }}
              >
                <Wrench size={13} /> Khu kỹ thuật nền tảng (dành cho vận hành hệ thống)
              </button>
            </div>
          )}

          <p className="auth-footnote">
            Phiên mô phỏng cục bộ (60 phút) · Không gửi dữ liệu ra máy chủ ngoài · {businessRoles.length} vai trò doanh nghiệp.
          </p>
        </section>

        {/* Secondary Architectural Editorial Showcase (Desktop side panel, below form on mobile) */}
        <aside className="auth-showcase-glass auth-brand-secondary">
          <p className="auth-kicker">ARVESSA · ĐỒNG HÀNH TỪ BUỔI XEM NHÀ ĐẾN NGÀY NHẬN CHÌA KHÓA</p>
          <h2>
            Thông tin rõ ràng cho khách mua.
            <br />
            <em>Trách nhiệm mạch lạc cho từng đội ngũ.</em>
          </h2>
          <p className="auth-showcase-copy">
            Khách hàng theo dõi đúng lịch tham quan, báo giá, tiến độ thanh toán và bàn giao theo từng mã căn. Đội ngũ kinh doanh, pháp chế, kế toán và đại lý xử lý công việc trên cùng một hồ sơ thống nhất.
          </p>
          <div className="auth-quick-preview-links">
            <Link href="/projects">
              Xem danh mục dự án <ArrowUpRight size={14} />
            </Link>
            <Link href="/showroom">
              Mở Showroom 3D <ArrowUpRight size={14} />
            </Link>
            <Link href="/explorer?mode=aerial">
              Tổng mặt bằng <ArrowUpRight size={14} />
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
