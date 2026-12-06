import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Phone, MapPin, Calculator, Menu, X, Send, Mail, ArrowUp, UserRound, LogIn, Clock } from "lucide-react";
import useSessionUser from "../hooks/useSessionUser";
import { isPanelAdmin } from "../services/apiService";
import { SITE } from "../data/siteContent";
import "../assets/style/public.css";

// آیکن‌های برند در نسخه‌های جدید lucide نیستند؛ SVG داخلی
const svg = (children) => ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const Instagram = svg(<><rect x="2" y="2" width="20" height="20" rx="5" /><path d="M16 11.4a4 4 0 1 1-7.9 1.2 4 4 0 0 1 7.9-1.2z" /><line x1="17.5" y1="6.5" x2="17.5" y2="6.5" /></>);
const Linkedin = svg(<><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></>);
const Youtube = svg(<><path d="M22.5 6.4a2.8 2.8 0 0 0-2-2C18.8 4 12 4 12 4s-6.8 0-8.5.4a2.8 2.8 0 0 0-2 2C1 8.1 1 12 1 12s0 3.9.5 5.6a2.8 2.8 0 0 0 2 2C5.2 20 12 20 12 20s6.8 0 8.5-.4a2.8 2.8 0 0 0 2-2C23 15.9 23 12 23 12s0-3.9-.5-5.6z" /><polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" /></>);

const NAV = [
  ["/", "صفحه اصلی"], ["/products", "محصولات"], ["/services", "خدمات"], ["/portfolio", "نمونه‌کارها"],
  ["/blog", "مقالات"], ["/about", "درباره ما"], ["/contact", "تماس با ما"],
];
const FOOTER_LINKS = [
  ["/products", "محصولات"], ["/portfolio", "نمونه‌کارها"], ["/blog", "اخبار و مقالات"], ["/about", "درباره ما"],
  ["/careers", "فرصت‌های شغلی"], ["/courses", "دوره‌های آموزشی"], ["/faq", "سوالات متداول"],
];
const FOOTER_SERVICES = [
  ["/request?type=install", "نصب و راه‌اندازی"], ["/request?type=repair", "تعمیر و نگهداری"], ["/request?type=parts", "تامین قطعات"],
  ["/request?type=consult", "مشاوره تخصصی"], ["/warranty", "استعلام گارانتی"], ["/calculator", "استعلام قیمت"],
];

const Brand = () => (
  <Link to="/" className="p-brand" aria-label="ماردین — صفحه اصلی">
    <span className="p-brand-mark">M</span>
    <span><b>MARDIN</b><small>کرکره برقی و تجهیزات مرتبط</small></span>
  </Link>
);

export default function Layout() {
  const [open, setOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const { pathname } = useLocation();
  const me = useSessionUser();
  const accountTo = me?.token ? (isPanelAdmin(me.roles) ? "/dashboard" : "/account") : "/join";

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const navClass = ({ isActive }) => (isActive ? "is-active" : "");

  return (
    <div className="pub" dir="rtl">
      <div className="p-topbar">
        <div className="p-wrap">
          <div className="p-topbar-group">
            <a href={`tel:${SITE.phoneRaw}`}><Phone size={13} /> {SITE.phone}</a>
            <span className="p-hide-sm"><Clock size={13} /> {SITE.hours}</span>
          </div>
          <div className="p-topbar-group p-hide-sm">
            <Link to="/blog">اخبار و مقالات</Link><Link to="/careers">فرصت‌های شغلی</Link>
            <Link to="/warranty">استعلام گارانتی</Link><Link to="/faq">سوالات متداول</Link>
          </div>
        </div>
      </div>

      <header className="p-header">
        <div className="p-wrap">
          <Brand />
          <nav className="p-nav" aria-label="منوی اصلی">
            {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} className={navClass}>{label}</NavLink>)}
          </nav>
          <div className="p-header-actions">
            <Link to={accountTo} className="p-btn p-btn-ghost p-btn-sm">
              {me?.token ? <><UserRound size={16} /> حساب من</> : <><LogIn size={16} /> ورود / ثبت‌نام</>}
            </Link>
            <Link to="/calculator" className="p-btn p-btn-primary p-btn-sm"><Calculator size={16} /> استعلام قیمت</Link>
            <button type="button" className="p-burger" onClick={() => setOpen(true)} aria-label="باز کردن منو" aria-expanded={open}><Menu size={22} /></button>
          </div>
        </div>
      </header>

      <div className={`p-drawer ${open ? "is-open" : ""}`} aria-hidden={!open}>
        <div className="p-drawer-bg" onClick={() => setOpen(false)} />
        <aside className="p-drawer-panel" aria-label="منوی موبایل">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Brand />
            <button type="button" className="p-burger" style={{ display: "grid" }} onClick={() => setOpen(false)} aria-label="بستن منو"><X size={22} /></button>
          </div>
          <nav>
            {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} className={navClass}>{label}</NavLink>)}
            <NavLink to="/request" className={navClass}>ثبت درخواست خدمات</NavLink>
            <NavLink to="/warranty" className={navClass}>استعلام گارانتی</NavLink>
          </nav>
          <div style={{ display: "grid", gap: 10, marginTop: "auto" }}>
            <Link to={accountTo} className="p-btn p-btn-ghost">{me?.token ? "حساب من" : "ورود / ثبت‌نام"}</Link>
            <Link to="/calculator" className="p-btn p-btn-primary"><Calculator size={16} /> استعلام قیمت</Link>
          </div>
        </aside>
      </div>

      <main id="main"><Outlet /></main>

      <footer className="p-footer">
        <div className="p-wrap p-footer-grid">
          <div>
            <Brand />
            <p style={{ marginTop: 16, fontSize: 14, lineHeight: 2.1, maxWidth: 320 }}>ارائه‌دهنده‌ی راهکارهای نوین کرکره برقی، درب جکی و ریلی و سایبان برقی با گارانتی معتبر و پشتیبانی در سراسر کشور.</p>
            <div className="p-social">
              <a href={SITE.socials.instagram} aria-label="اینستاگرام"><Instagram size={18} /></a>
              <a href={SITE.socials.linkedin} aria-label="لینکدین"><Linkedin size={18} /></a>
              <a href={SITE.socials.telegram} aria-label="تلگرام"><Send size={18} /></a>
              <a href={SITE.socials.youtube} aria-label="یوتیوب"><Youtube size={18} /></a>
            </div>
          </div>
          <div><h4>دسترسی سریع</h4><ul>{FOOTER_LINKS.map(([to, l]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul></div>
          <div><h4>خدمات</h4><ul>{FOOTER_SERVICES.map(([to, l]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul></div>
          <div>
            <h4>تماس با ما</h4>
            <ul className="p-footer-contact">
              <li><MapPin size={17} /><span>{SITE.address}</span></li>
              <li><Phone size={17} /><a href={`tel:${SITE.phoneRaw}`}>{SITE.phone}</a></li>
              <li><Mail size={17} /><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
              <li><Clock size={17} /><span>{SITE.hours}</span></li>
            </ul>
          </div>
        </div>
        <div className="p-footer-bottom"><div className="p-wrap"><span>© {new Date().toLocaleDateString("fa-IR", { year: "numeric" })} ماردین — تمامی حقوق محفوظ است.</span><span>طراحی و توسعه: گروه فناوری ماردین</span></div></div>
      </footer>

      <div className="p-fab">
        {showTop && <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="بازگشت به بالا"><ArrowUp size={20} /></button>}
        <a href={`tel:${SITE.phoneRaw}`} aria-label="تماس تلفنی"><Phone size={20} /></a>
      </div>
    </div>
  );
}
