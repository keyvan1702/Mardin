import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LuSave, LuSmartphone, LuLogOut, LuTrash2 } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import FormSection from "../component/ui/FormSection";
import Panel from "../component/ui/Panel";
import Modal from "../component/crud/Modal";
import AccountSecurity from "../component/AccountSecurity";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import { FormFields } from "../component/crud/FormFields";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import { useToast } from "../component/ToastContext";
import { normalizePhone, getStoredUser, saveUser, clearUser } from "../component/Login";
import { api, apiErrorMessage } from "../services/apiService";
import { logActivity } from "../services/actions";
import { API_ROLE_LABELS, ROLE_LABELS, normalizeRole } from "../utils/permissions";
import { fmtDateTime, initials, toFaDigits, tofa, toLatinDigits } from "../utils/format";

const METHODS = { password: "رمز عبور", otp: "کد پیامکی", reset: "بازیابی رمز", phone_change: "تغییر شماره", email_change: "تغییر ایمیل" };
const STATUS = { success: ["موفق", "success"], failed: ["ناموفق", "danger"], locked: ["قفل‌شده", "gold"], suspended: ["حساب معلق", "danger"] };
const digits6 = (v) => toLatinDigits(v).replace(/\D/g, "").slice(0, 6);

// شمارنده‌ی معکوس برای «ارسال مجدد» (resend_after پاسخ API بر حسب ثانیه)
function useCountdown() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return undefined;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, setLeft];
}

const codeOf = (e) => e?.data?.code;

// تغییر شماره (طبق API): POST /auth/reauth/phone-code ← POST /auth/phone/send ← POST /auth/phone/verify
// کد شماره‌ی فعلی (current_phone_code) + شماره‌ی جدید ← کد پیامک‌شده به شماره‌ی جدید ← تأیید
function PhoneDialog({ onDone, onClose }) {
  const [step, setStep] = useState(0); // 0 ارسال کد شماره‌ی فعلی | 1 شماره‌ی جدید | 2 کد شماره‌ی جدید
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [byPassword, setByPassword] = useState(false); // تأیید هویت با رمز عبور به‌جای کد شماره‌ی فعلی
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [curLeft, setCurLeft] = useCountdown();
  const [newLeft, setNewLeft] = useCountdown();

  const go = async (fn) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(apiErrorMessage(e)); return e; } finally { setBusy(false); }
    return null;
  };

  const sendCurrent = () => go(async () => {
    const r = await api.profile.sendCurrentPhoneCode();
    setCurLeft(Number(r.resend_after) || 0);
    setByPassword(false); setCurrent(""); setStep(1);
  }).then((e) => {
    // reauth_code_unavailable: ارسال کد به شماره‌ی فعلی برای این حساب ممکن نیست ← با رمز عبور تأیید شود
    if (e && codeOf(e) === "reauth_code_unavailable") { setError(""); setByPassword(true); setStep(1); }
  });

  const credentials = () => (byPassword ? { password } : { current_phone_code: current });

  const sendNew = () => go(async () => {
    const p = normalizePhone(phone);
    if (!/^09\d{9}$/.test(p)) throw new Error("شماره‌ی جدید را درست وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).");
    if (byPassword ? !password : current.length !== 6) throw new Error(byPassword ? "رمز عبور فعلی را وارد کنید." : "کد ۶ رقمی شماره‌ی فعلی را وارد کنید.");
    const r = await api.profile.sendPhoneChange({ phone: p, ...credentials() });
    setPhone(p); setCode(""); setNewLeft(Number(r.resend_after) || 0); setStep(2);
  }).then((e) => {
    // کد شماره‌ی فعلی نامعتبر/منقضی: همین‌جا بماند تا کد را اصلاح یا دوباره درخواست کند
    if (e && codeOf(e) === "otp_invalid") setCurrent("");
    if (e && codeOf(e) === "password_incorrect") setPassword("");
  });

  const verify = async () => {
    const e = await go(async () => {
      if (code.length !== 6) throw new Error("کد ۶ رقمی را وارد کنید.");
      onDone(await api.profile.verifyPhoneChange({ phone, code }));
    });
    if (!e) return;
    const c = codeOf(e);
    if (c === "phone_unavailable") setStep(1);                 // شماره‌ی دیگری انتخاب شود
    else if (c === "otp_too_many_attempts") setCode("");       // باید کد جدید گرفت
  };

  const titles = ["ارسال کد به شماره‌ی فعلی", "شماره‌ی جدید", "تأیید شماره‌ی جدید"];
  return (
    <Modal title={`تغییر شماره موبایل • ${tofa(step + 1)} از ۳`} onClose={onClose} size="sm">
      <div className="modalform">
        <h3 className="subhead">{titles[step]}</h3>
        {step === 0 && <p className="muted">برای اطمینان، اول یک کد ۶ رقمی به شماره‌ی فعلی‌تان پیامک می‌شود.</p>}
        {step === 0 && <button type="button" className="btnsecondary btnxs" disabled={busy} onClick={() => { setByPassword(true); setStep(1); setError(""); }}>تأیید با رمز عبور</button>}
        {step === 1 && (
          <>
            {byPassword && <p className="muted">تأیید با کد پیامکی برای این حساب ممکن نیست؛ برای اطمینان رمز عبور فعلی‌تان را وارد کنید.</p>}
            <FormFields
              fields={[
                byPassword
                  ? { key: "password", label: "رمز عبور فعلی", type: "password", required: true }
                  : { key: "current", label: "کد پیامک‌شده به شماره‌ی فعلی", type: "tel", required: true },
                { key: "phone", label: "شماره‌ی جدید", type: "tel", required: true },
              ]}
              values={{ current, password, phone }}
              onChange={(k, v) => (k === "current" ? setCurrent(digits6(v)) : k === "password" ? setPassword(v) : setPhone(v))}
            />
            {byPassword ? (
              <button type="button" className="btnsecondary btnxs" disabled={busy} onClick={sendCurrent}>تلاش دوباره با کد پیامکی</button>
            ) : (
              <button type="button" className="btnsecondary btnxs" disabled={busy || curLeft > 0} onClick={sendCurrent}>
                {curLeft > 0 ? `ارسال مجدد کد شماره‌ی فعلی (${tofa(curLeft)} ثانیه)` : "ارسال مجدد کد شماره‌ی فعلی"}
              </button>
            )}
          </>
        )}
        {step === 2 && (
          <>
            <p className="muted">کد ۶ رقمی به شماره‌ی <bdi dir="ltr">{toFaDigits(phone)}</bdi> پیامک شد.</p>
            <FormFields fields={[{ key: "code", label: "کد پیامک‌شده به شماره‌ی جدید", type: "tel", required: true }]} values={{ code }} onChange={(k, v) => setCode(digits6(v))} />
            <button type="button" className="btnsecondary btnxs" disabled={busy || newLeft > 0} onClick={() => go(async () => {
              const r = await api.profile.sendPhoneChange({ phone, ...credentials() });
              setNewLeft(Number(r.resend_after) || 0); setCode("");
            }).then((e) => { if (e && ["otp_invalid", "password_incorrect"].includes(codeOf(e))) { setStep(1); setCurrent(""); setPassword(""); } })}>
              {newLeft > 0 ? `ارسال مجدد کد (${tofa(newLeft)} ثانیه)` : "ارسال مجدد کد"}
            </button>
          </>
        )}
        {error && <p className="formerror" role="alert">{error}</p>}
        <footer className="modalfoot">
          <button type="button" className="btnsecondary" onClick={onClose}>انصراف</button>
          {step === 2 && <button type="button" className="btnsecondary" disabled={busy} onClick={() => { setStep(1); setError(""); }}>ویرایش شماره</button>}
          {step === 0 && <button type="button" className="btnprimary" disabled={busy} onClick={sendCurrent}>ارسال کد</button>}
          {step === 1 && <button type="button" className="btnprimary" disabled={busy} onClick={sendNew}>ارسال کد به شماره‌ی جدید</button>}
          {step === 2 && <button type="button" className="btnprimary" disabled={busy} onClick={verify}>تأیید و ذخیره</button>}
        </footer>
      </div>
    </Modal>
  );
}

// حذف حساب با کد پیامکی شماره‌ی فعلی
function DeleteAccountDialog({ onClose, onDone }) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async (fn) => { setBusy(true); setError(""); try { await fn(); } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(false); } };

  return (
    <Modal title="حذف حساب" onClose={onClose} size="sm">
      <div className="modalform">
        <p className="confirmtext">حساب شما حذف و از همه‌ی دستگاه‌ها خارج می‌شوید. برای تأیید، کد پیامکی شماره‌ی فعلی لازم است.</p>
        {sent && <FormFields fields={[{ key: "code", label: "کد پیامک‌شده", type: "tel", required: true }]} values={{ code }} onChange={(k, v) => setCode(digits6(v))} />}
        {error && <p className="formerror" role="alert">{error}</p>}
        <footer className="modalfoot">
          <button type="button" className="btnsecondary" onClick={onClose}>انصراف</button>
          {!sent ? (
            <button type="button" className="btnprimary" disabled={busy} onClick={() => go(async () => { await api.profile.sendCurrentPhoneCode(); setSent(true); })}>ارسال کد تأیید</button>
          ) : (
            <button type="button" className="btndanger" disabled={busy} onClick={() => go(async () => { if (code.length !== 6) throw new Error("کد ۶ رقمی را وارد کنید."); await api.profile.destroy(code); onDone(); })}>حذف حساب</button>
          )}
        </footer>
      </div>
    </Modal>
  );
}

const SettingsProfile = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const session = getStoredUser();
  const [user, setUser] = useState(null);
  const [name, setName] = useState(session?.name || "");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [devices, setDevices] = useState([]);
  const [history, setHistory] = useState({ items: [], meta: null });
  const [histPage, setHistPage] = useState(1);
  const [dialog, setDialog] = useState(null); // phone | delete
  const [revoking, setRevoking] = useState(null);

  const syncSession = (u) => {
    const cur = getStoredUser();
    if (!cur) return;
    // نشست فعلی با همان محل ذخیره‌سازی (local یا session) به‌روز می‌شود
    const remember = !!localStorage.getItem("mardin_auth");
    saveUser({ token: cur.token, user: { ...cur, name: u.name, phone: u.phone } }, remember);
  };

  const loadAll = useCallback(async () => {
    try { const u = await api.profile.get(); setUser(u); setName(u.name); } catch (e) { toast.error(apiErrorMessage(e)); }
    try { setDevices(await api.profile.devices()); } catch { /* نمایش داده نمی‌شود */ }
  }, [toast]);
  useEffect(() => { loadAll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    api.profile.loginHistory({ per_page: 8, page: histPage }).then(setHistory).catch(() => {});
  }, [histPage]);

  const role = normalizeRole(session?.role);

  const saveName = async (e) => {
    e.preventDefault();
    if (!name.trim()) { setFormError("نام را وارد کنید."); return; }
    setSaving(true); setFormError("");
    try {
      const u = await api.profile.update(name.trim());
      setUser(u); syncSession(u);
      logActivity("update", "ویرایش پروفایل");
      toast.success("پروفایل ذخیره شد");
    } catch (err) { setFormError(apiErrorMessage(err)); } finally { setSaving(false); }
  };

  return (
    <div className="modulepage">
      <PageHeader title="پروفایل من" subtitle="اطلاعات حساب، دستگاه‌های وارد‌شده و سابقه‌ی ورود" />

      <section className="profilecard">
        <span className="profilecardavatar">{initials(name) || "؟"}</span>
        <div>
          <h2>{name || "کاربر"}</h2>
          <p className="rolechips">
            <Badge tone={role === "manager" ? "gold" : "info"}>{ROLE_LABELS[role]}</Badge>
            {(user?.roles || []).filter((r) => !["super-admin", "admin", "operator", "accountant"].includes(r)).map((r) => <Badge key={r} tone="slate">{API_ROLE_LABELS[r] || r}</Badge>)}
          </p>
        </div>
      </section>

      <form className="formcard formcard-flush" onSubmit={saveName} noValidate>
        {formError && <p className="formerror formerror-inline" role="alert">{formError}</p>}
        <FormSection title="اطلاعات حساب" hint="فقط نام از همین‌جا تغییر می‌کند؛ شماره‌ی موبایل مسیر تأیید جدا دارد">
          <FormFields
            fields={[{ key: "name", label: "نام و نام خانوادگی", type: "text", required: true, span: 2 }]}
            values={{ name }}
            onChange={(k, v) => setName(v)}
            autoFocusFirst={false}
          />
          <div className="phonerow">
            <div>
              <span className="fieldlabel">شماره موبایل</span>
              <p className="phonevalue" dir="ltr">{toFaDigits(user?.phone || session?.phone || "—")}</p>
            </div>
            <button type="button" className="btnsecondary btnxs" onClick={() => setDialog("phone")}><LuSmartphone /> تغییر شماره</button>
          </div>
        </FormSection>
        <div className="formbar">
          <button type="submit" className="btnprimary" disabled={saving}><LuSave /> {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}</button>
        </div>
      </form>

      <Panel title="دستگاه‌های وارد‌شده" hint="می‌توانید هر دستگاه را از حساب خارج کنید" className="panel-flush">
        <ul className="devicelist">
          {devices.length === 0 && <li className="muted devicenone">دستگاهی یافت نشد.</li>}
          {devices.map((d) => (
            <li key={d.id}>
              <div className="deviceinfo">
                <strong>{d.name || "دستگاه ناشناس"} {d.is_current && <Badge tone="success">این دستگاه</Badge>}</strong>
                <span className="muted">آخرین استفاده: {d.last_used_at ? fmtDateTime(d.last_used_at) : "—"} • ورود: {fmtDateTime(d.created_at)}</span>
              </div>
              {!d.is_current && (
                <button type="button" className="btnsecondary btnxs" disabled={revoking === d.id} onClick={async () => {
                  setRevoking(d.id);
                  try { await api.profile.revokeDevice(d.id); setDevices((l) => l.filter((x) => x.id !== d.id)); toast.success("دستگاه از حساب خارج شد"); } catch (e) { toast.error(apiErrorMessage(e)); } finally { setRevoking(null); }
                }}><LuLogOut /> خروج</button>
              )}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="سابقه‌ی ورود" className="panel-flush">
        <DataTable
          columns={[
            { key: "at", header: "زمان", render: (r) => fmtDateTime(r.created_at) },
            { key: "method", header: "روش", render: (r) => METHODS[r.method] || r.method },
            { key: "status", header: "نتیجه", render: (r) => <Badge tone={(STATUS[r.status] || ["", "slate"])[1]}>{(STATUS[r.status] || [r.status])[0]}</Badge> },
            { key: "ip", header: "آی‌پی", render: (r) => <span dir="ltr">{r.ip || "—"}</span> },
          ]}
          rows={history.items}
          empty="سابقه‌ای ثبت نشده است."
        />
        {(history.meta?.lastPage || 1) > 1 && (
          <nav className="pager" aria-label="صفحه‌بندی">
            <button type="button" className="btnsecondary btnxs" disabled={histPage <= 1} onClick={() => setHistPage((p) => p - 1)}>قبلی</button>
            <span>{tofa(histPage)} از {tofa(history.meta.lastPage)}</span>
            <button type="button" className="btnsecondary btnxs" disabled={histPage >= history.meta.lastPage} onClick={() => setHistPage((p) => p + 1)}>بعدی</button>
          </nav>
        )}
      </Panel>

      <AccountSecurity user={user} onLoggedOutAll={() => { clearUser(); navigate("/login", { replace: true }); }} />

      <Panel title="حذف حساب" hint="این کار حساب شما را غیرفعال می‌کند و از همه‌ی دستگاه‌ها خارج می‌شوید">
        <button type="button" className="btnsecondary" onClick={() => setDialog("delete")}><LuTrash2 /> حذف حساب من</button>
      </Panel>

      {dialog === "phone" && (
        <PhoneDialog
          onClose={() => setDialog(null)}
          onDone={(u) => { setUser(u); syncSession(u); setDialog(null); loadAll(); setHistPage(1); toast.success("شماره‌ی جدید تأیید شد؛ بقیه‌ی نشست‌ها بسته شدند"); logActivity("update", "تغییر شماره موبایل"); }}
        />
      )}
      {dialog === "delete" && (
        <DeleteAccountDialog
          onClose={() => setDialog(null)}
          onDone={() => { clearUser(); toast.info("حساب شما حذف شد"); navigate("/login", { replace: true }); }}
        />
      )}
    </div>
  );
};

export default SettingsProfile;
