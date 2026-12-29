import React, { useCallback, useEffect, useRef, useState } from "react";
import { UserRound, MapPin, LogOut, CheckCircle2, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "../../assets/style/quote.css";
import Field from "../../component/public/Field";
import { initialOf } from "../../component/public/UserPanelBits";
import useSessionUser from "../../hooks/useSessionUser";
import useAsyncAction from "../../hooks/useAsyncAction";
import { AUTH_KEY, api, apiErrorMessage, clearSession, saveSession, getSession } from "../../services/apiService";
import AddressBook from "../../component/public/AddressBook";
import WorkforceSection from "../../component/public/WorkforceSection";

const ROLE_FA = { customer: "مشتری", technician: "نصاب", learner: "هنرجو", operator: "اپراتور", accountant: "حسابدار", admin: "ادمین", "super-admin": "مدیر کل" };

// 404 یعنی «هنوز چیزی ثبت نشده»؛ خطای واقعی بالا می‌رود
const load = (fn) => fn().catch((e) => (e?.status === 404 ? null : Promise.reject(e)));

export default function UserPanelProfile() {
  const me = useSessionUser();
  const navigate = useNavigate();
  const { busy, run } = useAsyncAction();
  const roles = me?.roles || [];
  const isCustomer = roles.includes("customer");

  const [name, setName] = useState(me?.name || "");
  const [customer, setCustomer] = useState({ loaded: false, data: null });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const timer = useRef(null);

  const flash = useCallback((type, text) => {
    setMsg({ type, text });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg({ type: "", text: "" }), 6000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  // اگر نشست دیرتر برسد یا نام از جای دیگر عوض شود، فیلد هم هماهنگ می‌شود
  useEffect(() => { setName(me?.name || ""); }, [me?.name]);

  const refresh = useCallback(async () => {
    try {
      const c = isCustomer ? await load(() => api.profile.customer.get()) : null;
      setCustomer({ loaded: true, data: c });
    } catch (e) {
      setCustomer((s) => ({ ...s, loaded: true }));
      flash("error", apiErrorMessage(e));
    }
  }, [isCustomer, flash]);
  useEffect(() => { if (me?.token) refresh(); }, [me?.token, refresh]);

  const saveName = () => run(async () => {
    if (!name.trim()) { flash("error", "نام را وارد کنید."); return; }
    try {
      const u = await api.profile.update(name.trim());
      const s = getSession();
      const remember = !!localStorage.getItem(AUTH_KEY);
      saveSession({ token: s.token, user: { ...s, ...u, roles: u?.roles || s.roles, role: s.role } }, remember);
      flash("ok", "نام شما ذخیره شد.");
    } catch (e) { flash("error", apiErrorMessage(e)); }
  });

  const logout = () => run(async () => {
    try { await api.auth.logout(); } catch { /* ignore */ }
    clearSession();
    navigate("/", { replace: true });
  });

  const nameDirty = name.trim() !== (me?.name || "") && name.trim() !== "";

  return (
    <div className="p-up-profile">
      <header className="p-up-head">
        <div>
          <span className="p-eyebrow">حساب کاربری</span>
          <h1 className="p-up-title">پروفایل من</h1>
          <p className="p-up-sub">اطلاعات حساب و آدرس خود را مدیریت کنید.</p>
        </div>
      </header>

      {msg.text && (
        <div className={`p-alert p-up-toast ${msg.type === "ok" ? "p-alert-ok" : "p-alert-error"}`} role="status" aria-live="polite">
          {msg.type === "ok" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}{msg.text}
        </div>
      )}

      <div className="p-up-profile-grid">
        <aside className="p-up-idcard">
          <div className="p-avatar" aria-hidden="true">{initialOf(me?.name)}</div>
          <h2>{me?.name || "کاربر ماردین"}</h2>
          <p className="p-hint" dir="ltr">{me?.phone}</p>
          <div className="p-up-roles">{roles.map((r) => <span key={r}>{ROLE_FA[r] || r}</span>)}</div>
          <button type="button" className="p-btn p-btn-ghost p-btn-sm" onClick={logout} disabled={busy}><LogOut size={15} /> خروج از حساب</button>
        </aside>

        <div className="p-up-stack">
          <section className="p-up-sec">
            <div className="p-up-sec-head"><span className="p-up-stat-ico"><UserRound size={20} /></span><h3>اطلاعات شخصی</h3></div>
            <div className="p-form-row">
              <Field label="نام و نام خانوادگی" htmlFor="up-name"><input id="up-name" className="p-input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="شماره موبایل" htmlFor="up-phone" hint="تغییر شماره از پنل مدیریت یا پشتیبانی"><input id="up-phone" className="p-input" dir="ltr" value={me?.phone || ""} readOnly /></Field>
            </div>
            <div className="p-up-sec-actions">
              <button type="button" className="p-btn p-btn-dark p-btn-sm" onClick={saveName} disabled={busy || !nameDirty}>ذخیره‌ی نام</button>
            </div>
          </section>

          <section className="p-up-sec" id="addresses">
            <div className="p-up-sec-head"><span className="p-up-stat-ico"><MapPin size={20} /></span><h3>آدرس‌ها</h3></div>
            {!isCustomer ? (
              <div className="p-alert p-alert-info">
                <AlertCircle size={18} />
                ثبت آدرس فقط برای حساب مشتری است. نقش این حساب: {roles.map((r) => ROLE_FA[r] || r).join("، ") || "نامشخص"}. برای ثبت آدرس خارج شوید و با شماره‌ی یک مشتری وارد شوید.
              </div>
            ) : !customer.loaded ? <p className="p-hint">در حال دریافت...</p> : <AddressBook userId={me.id} profile={customer.data} onSaved={(c) => setCustomer({ loaded: true, data: c })} flash={flash} />}
          </section>

          <WorkforceSection flash={flash} />
        </div>
      </div>
    </div>
  );
}
