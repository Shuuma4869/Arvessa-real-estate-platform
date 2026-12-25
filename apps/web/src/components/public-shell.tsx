"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, ArrowUpRight, Clock, MapPin, Phone } from "lucide-react";
import { brand } from "@/lib/brand";
import { useDemo } from "@/services/store";
import { SoundBar } from "./sound-bar";

export function PublicShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [lang, setLang] = useState<"vi" | "en">("vi");
  const path = usePathname();
  const { session } = useDemo();
  const isHero = path === "/";
  const isShowroom = path === "/showroom";
  const isExplorer = path === "/explorer";
  const isLightHeader = !isHero || scrolled;

  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 40);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  const navLinks =
    lang === "en"
      ? [
          { href: "/discover", label: "Collection" },
          { href: "/showroom", label: "3D Showroom" },
          { href: "/explorer?mode=aerial", label: "Masterplan" },
          { href: "/projects/stillwater", label: "Projects" },
          { href: "/journal", label: "Journal" },
        ]
      : [
          { href: "/discover", label: "Bộ sưu tập" },
          { href: "/showroom", label: "Showroom 3D" },
          { href: "/explorer?mode=aerial", label: "Tổng mặt bằng" },
          { href: "/projects/stillwater", label: "Dự án" },
          { href: "/journal", label: "Góc nhìn" },
        ];

  return (
    <>
      <header
        data-scrolled={scrolled ? "true" : "false"}
        data-tone={isLightHeader ? "light" : "crystal"}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        className={`public-header ${isHero ? "on-hero" : ""} ${isLightHeader ? "is-light-glass" : "is-crystal-glass"} ${isShowroom ? "on-showroom" : ""} ${isExplorer ? "on-explorer" : ""}`}
      >
        <Link href="/" className="header-brand-link" aria-label="ARVESSA — Trang chủ">
          <img
            className="logo"
            src={isLightHeader ? brand.primary : brand.inverse}
            alt="ARVESSA"
            width="220"
            height="44"
          />
        </Link>
        <nav className={open ? "open" : ""} aria-label="Điều hướng chính">
          {navLinks.map((item) => {
            const active =
              item.href === "/explorer?mode=aerial"
                ? path === "/explorer"
                : path === item.href || path.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "is-active" : ""}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="header-actions">
          <button
            type="button"
            className="lang-pill"
            aria-label={lang === "vi" ? "Chuyển ngôn ngữ sang tiếng Anh" : "Switch language to Vietnamese"}
            onClick={() => setLang((l) => (l === "vi" ? "en" : "vi"))}
          >
            {lang === "vi" ? "VI" : "EN"}
          </button>
          <SoundBar tone={isLightHeader ? "light" : "dark"} />
          <Link
            className="header-account"
            href={
              session
                ? `/${session.role === "buyer" ? "buyer" : "crm"}/dashboard`
                : "/sign-in"
            }
          >
            {session
              ? lang === "en" ? "Workspace" : "Không gian của tôi"
              : lang === "en" ? "Sign in" : "Đăng nhập"}
            <ArrowUpRight size={15} />
          </Link>
          <button
            className="icon-button mobile-menu"
            aria-label="Mở điều hướng"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {children}
      <footer className="public-footer arvessa-obsidian-footer">
        <div className="footer-top">
          <div className="footer-brand-col">
            <img loading="lazy" src={brand.inverse} alt="ARVESSA" width="220" height="44" />
            <p className="brand-line">{brand.line}</p>
            <p className="footer-manifesto">
              Không gian kiến trúc ven sông được định hình bởi ánh sáng, vật liệu đá tự nhiên và trải nghiệm vận hành minh bạch xuyên suốt hành trình sở hữu.
            </p>
            <div className="footer-meta-list">
              <span><MapPin size={14} /> Thảo Điền, TP. Thủ Đức, TP.HCM (Vị trí minh họa)</span>
              <span><Clock size={14} /> 08:30 – 20:00 · Đón khách theo lịch hẹn</span>
              <span><Phone size={14} /> Hotline tư vấn demo: 1900 0000 (Giả lập)</span>
            </div>
          </div>
          <div>
            <h3>Trải nghiệm &amp; Sản phẩm</h3>
            <Link href="/showroom">Showroom 3D Điện ảnh</Link>
            <Link href="/explorer?mode=aerial">Tổng mặt bằng tương tác</Link>
            <Link href="/discover">Bộ sưu tập căn hộ</Link>
            <Link href="/compare">So sánh căn hộ</Link>
            <Link href="/finance">Dự tính tài chính</Link>
          </div>
          <div>
            <h3>Tư vấn &amp; Thương hiệu</h3>
            <Link href="/projects/stillwater">The Stillwater</Link>
            <Link href="/appointments">Đặt lịch tham quan</Link>
            <Link href="/contact">Liên hệ riêng tư</Link>
            <Link href="/faq">Câu hỏi thường gặp</Link>
            <Link href="/brand">Hệ nhận diện thương hiệu</Link>
          </div>
          <div>
            <h3>Pháp lý &amp; Hệ thống</h3>
            <Link href="/privacy">Bảo vệ dữ liệu (PDPL 91/2025)</Link>
            <Link href="/terms">Điều khoản sử dụng</Link>
            <Link href="/deposit-policy">Chính sách giữ căn &amp; cọc demo</Link>
            <Link href="/sign-in">Đăng nhập 9 vai trò</Link>
            <Link href="/showroom?view=cinema&unit=A0302">Chế độ WebGL GLB</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 ARVESSA · Architecture · Vision · Experience</span>
          <span>Bản trình diễn vận hành doanh nghiệp · Dữ liệu khách hàng, pháp lý &amp; giao dịch là giả lập.</span>
        </div>
      </footer>
    </>
  );
}
