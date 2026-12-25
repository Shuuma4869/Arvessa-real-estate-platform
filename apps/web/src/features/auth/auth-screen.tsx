"use client";
import { ArtImage } from "@/components/art-image";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ChevronDown, ShieldCheck, Building2, Sparkles } from "lucide-react";
import { z } from "zod";
import { roles, Role, roleNames } from "@/domain/types";
import { useDemo } from "@/services/store";
import { brand } from "@/lib/brand";
import { sound } from "@/lib/sound";
import { Button, Field } from "@/components/ui";

const roleEmails: Record<Role, string> = {
  buyer: "minhanh@example.test",
  sales: "sales.demo@example.test",
  leader: "leader.demo@example.test",
  support: "support.demo@example.test",
  legal: "legal.demo@example.test",
  finance: "finance.demo@example.test",
  manager: "manager.demo@example.test",
  admin: "admin.demo@example.test",
  platform: "platform.demo@example.test",
};
const roleSummary: Record<Role, string> = {
  buyer: "Cổng khách hàng: tiến trình 7 bước, đặt cọc, tiến độ 4 đợt, bàn giao & PDPL.",
  sales: "Không gian kinh doanh: lead, cơ hội Kanban, bảng hàng tháp và lịch xem.",
  leader: "Điều phối đội ngũ: phân bổ lịch hẹn, giám sát SLA và chuyển giao hồ sơ.",
  support: "Chăm sóc khách hàng: hàng đợi hỗ trợ theo SLA, hội thoại & bàn giao tồn tại.",
  legal: "Pháp chế: rà soát điều kiện Luật 29/2023 & 48/2026, diff hợp đồng & PDPL.",
  finance: "Tài chính: đối soát, quỹ số dư chung Q-04, sổ cái bất biến & hoa hồng 60/40.",
  manager: "Điều hành: KPI toàn dự án, phân tích tồn kho, phê duyệt & báo cáo.",
  admin: "Quản trị: phân quyền 9 vai trò, phiên bản CMS, Live Ops & đồng hồ mô phỏng.",
  platform: "Nền tảng đa tổ chức: giám sát workspace chính, Sandbox 02 & hỗ trợ kỹ thuật.",
};
const titles: Record<string, string> = {
  "sign-in": "Chào mừng trở lại.",
  "sign-up": "Bắt đầu hành trình.",
  "forgot-password": "Tìm lại quyền truy cập.",
  "reset-password": "Thiết lập mật khẩu demo.",
  verify: "Xác minh phiên demo.",
};
export default function AuthScreen({ mode }: { mode: string }) {
  const router = useRouter(),
    params = useSearchParams();
  const login = useDemo((s) => s.login);
  const run = useDemo((s) => s.run);
  const [role, setRole] = useState<Role>("buyer"),
    [visible, setVisible] = useState(false),
    [password, setPassword] = useState(""),
    [email, setEmail] = useState("minhanh@example.test"),
    [name, setName] = useState("Minh Anh"),
    [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [dirOpen, setDirOpen] = useState(true);
  const nextPage=params.get("next")??"";
  const targetId=nextPage.startsWith("/appointments?")?new URLSearchParams(nextPage.slice(nextPage.indexOf("?"))).get("property"):null;
  const destination=useDemo(state=>state.data.properties.find(p=>p.id===targetId));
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
      await new Promise((r) => setTimeout(r, 250));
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
      login(role);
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
    <main id="main" className="auth-layout">
      <aside className="auth-art">
        <ArtImage
          src="/images/signature/stillwater-arrival.webp"
          sizes="(max-width:960px) 100vw, 55vw"
          alt="Sảnh đón Arrival The Stillwater lúc hoàng hôn"
          width="1600"
          height="900"
        />
        <div className="auth-art-content">
          <p className="eyebrow">THE STILLWATER · ENTERPRISE PORTAL</p>
          <h1>
            Một không gian riêng.
            <br />
            <em>Một hành trình rõ ràng.</em>
          </h1>
          <p className="brand-line">{brand.line}</p>
          <div className="auth-telemetry-strip" aria-label="Thông số hệ thống mô phỏng">
            <div>
              <Building2 size={15} />
              <strong>48</strong>
              <span>Căn hộ mẫu</span>
            </div>
            <div>
              <ShieldCheck size={15} />
              <strong>9</strong>
              <span>Vai trò RBAC</span>
            </div>
            <div>
              <Sparkles size={15} />
              <strong>360°</strong>
              <span>Showroom 3D</span>
            </div>
          </div>
        </div>
      </aside>
      <section className="auth-panel">
        <Link href="/">
          <ArtImage
            src={brand.primary}
            className="logo"
            alt="ARVESSA"
            width="240"
            height="48"
          />
        </Link>
        <h2>{titles[mode]}</h2>
        {destination&&<p role="status">Tiếp tục đặt lịch xem căn <strong>{destination.id}</strong> sau khi đăng nhập. Bạn sẽ xác nhận ngày và giờ ở bước tiếp theo.</p>}
        <p className="demo-callout">
          Xác thực mô phỏng. Không nhập mật khẩu hoặc thông tin nhạy cảm thật.
          Dùng địa chỉ example.test; không gửi email/SMS.
        </p>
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
                    Độ mạnh: {strength}/4 · Mật khẩu chỉ ở bộ nhớ biểu mẫu,
                    không được lưu.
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
              <Field label="Vai trò trình diễn">
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {roleNames[r]}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="auth-role-preview" role="status">
                <strong>{roleNames[role]}</strong>
                <p>{roleSummary[role]}</p>
                <button
                  type="button"
                  className="auth-dir-toggle"
                  aria-expanded={dirOpen}
                  onClick={() => {
                    setDirOpen((v) => !v);
                    sound("ui.tap");
                  }}
                >
                  <span>Danh bạ truy cập nhanh 9 vai trò</span>
                  <ChevronDown size={15} />
                </button>
                {dirOpen && (
                  <div className="auth-role-chips" aria-label="Chọn nhanh vai trò">
                    {roles.map((r) => (
                      <button
                        key={r}
                        type="button"
                        aria-pressed={role === r}
                        onClick={() => {
                          setRole(r);
                          setEmail(roleEmails[r]);
                          sound("selection");
                        }}
                      >
                        {roleNames[r]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {busy
              ? "Đang xử lý…"
              : mode === "sign-in"
                ? "Vào không gian demo"
                : mode === "forgot-password"
                  ? "Mở quy trình đặt lại demo"
                  : mode === "verify"
                    ? "Xác minh và tiếp tục"
                    : "Tiếp tục"}
          </Button>
        </form>
        <div className="auth-links">
          <Link href={mode === "sign-in" ? "/sign-up" : "/sign-in"}>
            {mode === "sign-in" ? "Tạo tài khoản demo" : "Về đăng nhập"}
          </Link>
          <Link href="/forgot-password">Quên mật khẩu?</Link>
        </div>
        <p className="fine-print" style={{ marginTop: 30 }}>
          Phiên demo hết hạn sau 60 phút. Phân quyền trình bày ở frontend không
          thay thế xác thực và bảo vệ dữ liệu phía server.
        </p>
      </section>
    </main>
  );
}
