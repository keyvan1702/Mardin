import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Phone, PhoneCall, Copy, Search, ShieldCheck, UserRound } from "lucide-react";
import Field from "./Field";
import OtpModal from "./OtpModal";
import useSessionUser from "../../hooks/useSessionUser";
import { submitInquiry } from "../../services/publicApi";
import { normalizePhone } from "../Login";
import { DEVICES, SERVICE_TYPES, SITE, DEFAULT_LOCATION } from "../../data/siteContent";
import { DEVICE_ART } from "./DeviceArt";

const fa = (n) => n.toLocaleString("fa-IR");
const STEPS = ["انتخاب دستگاه", "توضیحات مشکل", "ثبت درخواست"];

/* «ترجیح می‌دهید ما تماس بگیریم؟» — فقط شماره‌ی موبایل، با OTP */
function CallbackForm() {
  const me = useSessionUser();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(me?.phone || "");
  const [st, setSt] = useState({ ref: "", error: "" });
  const [otpOpen, setOtpOpen] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    const p = normalizePhone(phone);
    if (!/^09\d{9}$/.test(p)) { setSt({ ref: "", error: "شماره موبایل را درست وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)." }); return; }
    if (!me?.token) { setOtpOpen(true); return; }
    try { setSt({ ref: submitInquiry("callback", { phone: p, userId: me.id, source: "wizard" }).ref, error: "" }); }
    catch (err) { setSt({ ref: "", error: err.message }); }
  };

  const onVerified = (user) => {
    setOtpOpen(false);
    try { setSt({ ref: submitInquiry("callback", { phone: normalizePhone(phone), userId: user.id, source: "wizard" }).ref, error: "" }); }
    catch (err) { setSt({ ref: "", error: err.message }); }
  };

  if (st.ref) {
    return (
      <div className="p-callback p-callback-ok" role="status">
        <Check size={22} aria-hidden="true" />
        <span><b>ثبت شد؛ کارشناس ماردین با شما تماس می‌گیرد.</b><small>کد پیگیری: <bdi dir="ltr">{st.ref}</bdi></small></span>
      </div>
    );
  }
  if (!open) return <button type="button" className="p-callback-toggle" onClick={() => setOpen(true)}><PhoneCall size={16} aria-hidden="true" /> ترجیح می‌دهید ما با شما تماس بگیریم؟</button>;

  return (
    <>
      <form className="p-callback" onSubmit={submit} noValidate>
        <label htmlFor="cb-phone">شماره‌تان را بدهید تا ما تماس بگیریم</label>
        <div className="p-callback-row">
          <input id="cb-phone" className="p-input" dir="ltr" inputMode="tel" autoComplete="tel" autoFocus placeholder="09123456789" value={phone}
            aria-invalid={st.error ? "true" : undefined} onChange={(e) => { setPhone(e.target.value); setSt({ ref: "", error: "" }); }} />
          <button type="submit" className="p-btn p-btn-dark"><PhoneCall size={17} /> تماس بگیرید</button>
        </div>
        {st.error && <p className="p-err" role="alert">{st.error}</p>}
        {!me?.token && <p className="p-hint"><ShieldCheck size={13} style={{ verticalAlign: "-2px" }} /> برای ثبت، شماره‌ی شما با کد پیامکی تأیید می‌شود.</p>}
      </form>
      <OtpModal open={otpOpen} onClose={() => setOtpOpen(false)} phone={phone} onDone={onVerified} />
    </>
  );
}

/**
 * ثبت درخواست در سه مرحله: ۱) انتخاب دستگاه ۲) توضیحات مشکل ۳) ثبت درخواست ← کد پیگیری
 * compact: نسخه‌ی داخل هیرو
 */
export default function RequestWizard({ compact = false }) {
  const me = useSessionUser();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [device, setDevice] = useState(null);
  const [f, setF] = useState({ type: "repair", desc: "", urgent: false, name: me?.name || "", phone: me?.phone || "", address: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  const [otpOpen, setOtpOpen] = useState(false);
  const head = useRef(null);
  const first = useRef(true);

  useEffect(() => { if (first.current) { first.current = false; return; } head.current?.focus({ preventScroll: true }); }, [step, done]);
  useEffect(() => { setF((x) => ({ ...x, name: me?.name || x.name, phone: me?.phone || x.phone })); }, [me?.id, me?.name, me?.phone]);

  const set = (k) => (e) => { const v = e.target.type === "checkbox" ? e.target.checked : e.target.value; setF((x) => ({ ...x, [k]: v })); setErrors((x) => ({ ...x, [k]: "" })); };

  const validate = () => {
    const er = {};
    if (!f.name.trim()) er.name = "نام را وارد کنید.";
    if (!/^09\d{9}$/.test(normalizePhone(f.phone))) er.phone = "شماره موبایل معتبر نیست.";
    setErrors(er);
    return !Object.keys(er).length;
  };

  const doSubmit = (user) => {
    if (f.type === "install" && user?.roles?.includes("customer")) {
      navigate(`/my/request?type=install`);
      return;
    }
    try {
      const dev = device?.label || "";
      const row = submitInquiry("service", {
        type: f.type, service: SERVICE_TYPES.find((t) => t.value === f.type)?.label, problem: dev,
        name: (user?.name || f.name).trim(), phone: normalizePhone(f.phone),
        address: f.address.trim(),
        description: (f.desc.trim() || (device?.issue ? `${device.issue}.` : "")).trim(),
        priority: f.urgent ? "urgent" : "normal",
        userId: user?.id || me?.id || null,
      });
      setDone({ ref: row.ref, phone: normalizePhone(f.phone) });
    } catch (err) { setError(err.message); }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    setError("");
    if (!me?.token) { setOtpOpen(true); return; }
    doSubmit(me);
  };

  const onVerified = (user) => { setOtpOpen(false); doSubmit(user); };

  const copy = () => { try { navigator.clipboard?.writeText(done.ref); } catch { /* بدون دسترسی به کلیپ‌بورد */ } };
  const restart = () => { setDone(null); setDevice(null); setStep(0); setF((x) => ({ ...x, type: "repair", desc: "", urgent: false, address: "" })); setError(""); };

  if (done) {
    return (
      <div className={`p-wiz p-wiz-doneWrap ${compact ? "p-wiz-compact" : ""}`}>
        <div className="p-wiz-done" role="status">
          <div className="p-okring" aria-hidden="true">
            <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" /><path d="M40 62l15 15 27-31" /></svg>
            <i /><i /><i />
          </div>
          <h2 ref={head} tabIndex={-1}>درخواست شما با موفقیت ثبت شد!</h2>
          <p>تکنسین‌های ما در اسرع وقت با شما تماس خواهند گرفت.</p>
          <div className="p-wiz-code"><small>کد پیگیری</small><b dir="ltr">{done.ref}</b><button type="button" onClick={copy} aria-label="کپی کد پیگیری"><Copy size={16} /></button></div>
          <div className="p-wiz-actions">
            <button type="button" className="p-btn p-btn-primary p-btn-lg p-btn-block" onClick={() => navigate("/my", { state: { successRef: done.ref } })}>
              <UserRound size={18} /> مشاهده در پنل من
            </button>
            <Link to={`/my/track?code=${encodeURIComponent(done.ref)}`} className="p-btn p-btn-ghost p-btn-lg p-btn-block"><Search size={18} /> پیگیری درخواست</Link>
          </div>
          <button type="button" className="p-link p-wiz-again" onClick={restart}>ثبت درخواست دیگر</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={`p-wiz ${compact ? "p-wiz-compact" : ""}`}>
        <ol className="p-stepper" aria-label={`مرحله ${fa(step + 1)} از ${fa(3)}`}>
          {STEPS.map((label, i) => (
            <li key={label} className="p-stp" data-state={i < step ? "done" : i === step ? "now" : "todo"} aria-current={i === step ? "step" : undefined}>
              <i>{i < step ? <Check size={18} /> : fa(i + 1)}</i><span>{label}</span>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <div className="p-wiz-step">
            <h2 ref={head} tabIndex={-1}>چه دستگاهی دچار مشکل شده؟</h2>
            <ul className="p-devs">
              {DEVICES.map((d) => (
                <li key={d.key}>
                  <button type="button" className="p-dev" aria-pressed={device?.key === d.key} onClick={() => setDevice(d)}>
                    <span className="p-dev-check" aria-hidden="true"><Check size={16} /></span>
                    <span className="p-dev-art">{DEVICE_ART[d.key]}</span>
                    <span className="p-dev-txt">{d.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="p-wiz-nav p-wiz-nav-center">
              <button type="button" className="p-btn p-btn-primary p-btn-lg p-next" disabled={!device} onClick={() => setStep(1)}>مرحله بعد <ArrowLeft size={18} /></button>
            </div>
            <CallbackForm />
          </div>
        )}

        {step === 1 && (
          <div className="p-wiz-step">
            <h2 ref={head} tabIndex={-1}>چه کمکی لازم دارید؟</h2>
            <p className="p-wiz-hint">دستگاه انتخاب‌شده: <b>{device?.label}</b></p>
            <div className="p-kinds" role="group" aria-label="نوع درخواست">
              {SERVICE_TYPES.map((t) => (
                <button key={t.value} type="button" className="p-kind" aria-pressed={f.type === t.value} onClick={() => setF((x) => ({ ...x, type: t.value }))}>{t.label}</button>
              ))}
            </div>
            <Field label="توضیحات (اختیاری)" htmlFor="w-desc"><textarea id="w-desc" className="p-textarea" value={f.desc} onChange={set("desc")} placeholder="چه اتفاقی افتاده؟ مدل دستگاه، صدا یا خطایی که می‌بینید…" /></Field>
            <label className="p-check p-wiz-urgent"><input type="checkbox" checked={f.urgent} onChange={set("urgent")} /> <span><b>فوری است</b><small>مثلاً کرکره باز مانده یا درب بسته نمی‌شود</small></span></label>
            <div className="p-wiz-nav">
              <button type="button" className="p-wiz-back" onClick={() => setStep(0)}><ArrowRight size={16} /> بازگشت</button>
              <button type="button" className="p-btn p-btn-primary p-btn-lg p-next" onClick={() => setStep(2)}>مرحله بعد <ArrowLeft size={18} /></button>
            </div>
          </div>
        )}

        {step === 2 && (
          <form className="p-wiz-step" onSubmit={submit} noValidate>
            <h2 ref={head} tabIndex={-1}>اطلاعات تماس</h2>
            <div className="p-wiz-fields">
              <Field label="نام و نام خانوادگی" htmlFor="w-name" required error={errors.name}>
                <input id="w-name" className="p-input" value={f.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
              </Field>
              <Field label="شماره موبایل" htmlFor="w-phone" required error={errors.phone}>
                <input id="w-phone" className="p-input" dir="ltr" inputMode="tel" autoComplete="tel" placeholder="09123456789" value={f.phone} onChange={set("phone")} aria-invalid={!!errors.phone} />
              </Field>
            </div>
            <Field label="محله یا آدرس (اختیاری)" htmlFor="w-addr"><input id="w-addr" className="p-input" value={f.address} onChange={set("address")} autoComplete="street-address" /></Field>
            {!me?.token && (
              <div className="p-alert p-alert-info"><ShieldCheck size={18} /> برای ثبت نهایی، شماره‌ی موبایل شما با کد پیامکی تأیید می‌شود.</div>
            )}
            {error && <p className="p-alert p-alert-error" role="alert">{error}</p>}
            <div className="p-wiz-nav">
              <button type="button" className="p-wiz-back" onClick={() => setStep(1)}><ArrowRight size={16} /> بازگشت</button>
              <button type="submit" className="p-btn p-btn-primary p-btn-lg p-next">ثبت درخواست <Check size={18} /></button>
            </div>
          </form>
        )}
      </div>

      <OtpModal open={otpOpen} onClose={() => setOtpOpen(false)} phone={f.phone} onDone={onVerified} />
    </>
  );
}