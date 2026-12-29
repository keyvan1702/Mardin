import React, { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { CreditCard, Home, ClipboardList, UserRound, LogOut, Phone, ArrowRight, Menu, X, Plus, LayoutDashboard, Search, ShieldCheck, Wrench, Calculator } from "lucide-react";
import useAsyncAction from "../../hooks/useAsyncAction";
import useSessionUser from "../../hooks/useSessionUser";
import { api, clearSession, isPanelAdmin } from "../../services/apiService";
import { SITE } from "../../data/siteContent";
import { initialOf } from "./UserPanelBits";
import "../../assets/style/public.css";
import "../../assets/style/userpanel.css";
import "../../assets/style/responsive.css";

const NAV = [
  { to: "/my", end: true, label: "خانه", icon: Home },
  { to: "/my/requests", label: "درخواست‌های من", short: "درخواست‌ها", icon: ClipboardList },
  { to: "/my/quote", label: "استعلام قیمت", short: "استعلام", icon: Calculator },
  { to: "/my/proforma", label: "خرید و پرداخت", icon: ClipboardList },
  { to: "/my/track", label: "پیگیری", icon: Search },
  { to: "/my/request", label: "ثبت درخواست", icon: Plus },
  { to: "/my/installations", label: "نصب‌های من", icon: ShieldCheck, role: "customer" },
  { to: "/my/missions", label: "مأموریت‌ها", icon: Wrench, role: "technician" },
  { to: "/my/profile", label: "پروفایل", icon: UserRound },
];

import "../../assets/style/panel-header.css";

export default function UserPanelLayout() {
  const me = useSessionUser();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { busy, run } = useAsyncAction();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  // قفل اسکرول پشت منو + بستن با Esc
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open]);

  // فقط مهمان به /join می‌رود؛ ادمین و کاربر عادی هر دو /my را می‌بینند
  if (!me?.token) return <Navigate to="/join" replace state={{ from: `${pathname}${search}` }} />;

  const isAdmin = isPanelAdmin(me.roles);
  const nav = NAV.filter((n) => !n.role || me.roles?.includes(n.role));
  const logout = () => run(async () => {
    try { await api.auth.logout(); } catch { /* حتی اگر توکن باطل شده بود خارج می‌شویم */ }
    clearSession();
    navigate("/", { replace: true });
  });

  const navClass = ({ isActive }) => `p-up-navlink ${isActive ? "is-active" : ""}`;
  const tabClass = ({ isActive }) => `p-up-tab ${isActive ? "is-active" : ""}`;

  return (
    <div className="pub p-up" dir="rtl">
      <header className="p-up-header">
        <div className="p-wrap p-up-header-wrap">
          <div className="p-up-brand">
            <Link to="/" className="p-up-brandmark" aria-label="ماردین — صفحه اصلی">M</Link>
            <div className="ph-title">
              <small>سلام{me.name ? `، ${me.name}` : ""}</small>
              <b>{[...NAV].reverse().find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`))?.label || "پنل من"}</b>
            </div>
          </div>
          <nav className="p-up-nav" aria-label="منوی پنل کاربر">
            {nav.map(({ to, end, label, icon: I }) => (
              <NavLink key={to} to={to} end={end} className={navClass}><I size={17} /> <span>{label}</span></NavLink>
            ))}
          </nav>
          <div className="p-up-actions">
            <a href={`tel:${SITE.phoneRaw}`} className="p-up-call" aria-label="تماس با پشتیبانی"><Phone size={15} /> پشتیبانی</a>
            <button type="button" className="p-up-logout" onClick={logout} disabled={busy}><LogOut size={16} /> خروج</button>
            <a href={`tel:${SITE.phoneRaw}`} className="p-up-iconbtn" aria-label="تماس با پشتیبانی"><Phone size={19} /></a>
          </div>
        </div>
      </header>

      {/* منوی کشویی (موبایل) */}
      <div className={`p-up-drawer ${open ? "is-open" : ""}`}>
        <div className="p-up-drawer-bg" onClick={() => setOpen(false)} />
        <aside className="p-up-drawer-panel" role="dialog" aria-modal="true" aria-label="منوی پنل">
          <div className="p-up-drawer-head">
            <b>منو</b>
            <button type="button" className="p-up-iconbtn" style={{ display: "grid" }} onClick={() => setOpen(false)} aria-label="بستن منو"><X size={20} /></button>
          </div>
          <div className="p-up-drawer-user">
            <span className="p-avatar" aria-hidden="true">{initialOf(me.name)}</span>
            <div><b>{me.name || "کاربر ماردین"}</b><small dir="ltr" style={{ textAlign: "right" }}>{me.phone}</small></div>
          </div>
          <nav aria-label="پیمایش پنل">
            {nav.map(({ to, end, label, icon: I }) => (
              <NavLink key={to} to={to} end={end} className={navClass}><I size={18} /> <span>{label}</span></NavLink>
            ))}
            {isAdmin && <NavLink to="/dashboard" className={navClass}><LayoutDashboard size={18} /> <span>ورود به پنل مدیریت</span></NavLink>}
          </nav>
          <div className="p-up-drawer-foot">
            <a href={`tel:${SITE.phoneRaw}`} className="p-btn p-btn-ghost p-btn-block"><Phone size={16} /> تماس با پشتیبانی</a>
            <Link to="/" className="p-btn p-btn-ghost p-btn-block"><ArrowRight size={16} /> بازگشت به سایت</Link>
            <button type="button" className="p-btn p-btn-dark p-btn-block" onClick={logout} disabled={busy}><LogOut size={16} /> خروج از حساب</button>
          </div>
        </aside>
      </div>

      <main className="p-up-main">
        <div className="p-wrap">
          <Outlet />
        </div>
      </main>

      {/* نوار پایین موبایل */}
      <nav className="p-up-tabbar" aria-label="ناوبری سریع">
        <NavLink to="/my/proforma" className={tabClass} aria-label="خرید و پرداخت"><span className="p-up-tab-ico"><CreditCard size={20} /></span>خرید</NavLink>
        <NavLink to="/my/requests" className={tabClass}><span className="p-up-tab-ico"><ClipboardList size={20} /></span>درخواست‌ها</NavLink>
        <NavLink to="/my" end className="p-up-tab p-up-tab-cta"><span className="p-up-tab-ico"><Home size={24} /></span>خانه</NavLink>
        <NavLink to="/my/profile" className={tabClass}><span className="p-up-tab-ico"><UserRound size={20} /></span>پروفایل</NavLink>
        <button type="button" className="p-up-tab" onClick={() => setOpen(true)} aria-label="باز کردن منو"><span className="p-up-tab-ico"><Menu size={20} /></span>منو</button>
      </nav>

      <footer className="p-up-footer">
        <div className="p-wrap p-up-footer-wrap">
          <span>© {new Date().toLocaleDateString("fa-IR", { year: "numeric" })} ماردین — پنل کاربری</span>
          <Link to="/" className="p-link"><ArrowRight size={14} /> بازگشت به سایت</Link>
        </div>
      </footer>
    </div>
  );
}
