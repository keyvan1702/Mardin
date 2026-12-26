import React, { useEffect, useRef, useState } from "react";
import { X, Smartphone, KeyRound, UserPlus, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";
import useAsyncAction from "../../hooks/useAsyncAction";
import { api, apiErrorMessage, saveSession, primaryRole } from "../../services/apiService";
import { normalizePhone } from "../Login";
import { toLatinDigits } from "../../utils/format";
import { DEFAULT_LOCATION } from "../../data/siteContent";

const device = () => `سایت ماردین - ${/Mobile|Android|iPhone/.test(navigator.userAgent) ? "موبایل" : "دسکتاپ"}`;


/**
 * احراز هویت با OTP درجا (modal) + ثبت‌نام خودکار برای شماره‌های جدید.
 * props:
 *   open, onClose
 *   phone: شماره‌ی اولیه (از فرم)
 *   onDone(user): بعد از تأیید موفق؛ user = { id, name, phone, roles, ... }
 */
export default function OtpModal({ open, onClose, phone: initialPhone = "", onDone }) {
  const { busy, run } = useAsyncAction();
  const [step, setStep] = useState("phone"); // phone | code | register
  const [phone, setPhone] = useState(initialPhone || "");
  const [code, setCode] = useState("");
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");
  const [regToken, setRegToken] = useState("");
  const [errors, setErrors] = useState({});
  const [reg, setReg] = useState({ name: "", address: "" });
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setPhone(initialPhone || "");
    setCode("");
    setError("");
    setErrors({});
    setReg({ name: "", address: "" });
    setRegToken("");
    setStep("phone");
    setWait(0);
    setTimeout(() => inputRef.current?.focus(), 60);
  }, [open, initialPhone]);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape" && !busy) onClose?.(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, busy, onClose]);

  if (!open) return null;

  const setR = (k) => (e) => {
    setReg((r) => ({ ...r, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
    setErrors((x) => ({ ...x, [k]: "" }));
  };

  // ورود از سایت عمومی فقط برای «کاربر» (مشتری)؛ نصاب، هنرجو و مدیریت پذیرفته نمی‌شوند
  const accept = (res) => {
    if (!(res.user?.roles || []).includes("customer")) {
      setError("ورود از این بخش فقط برای کاربران (مشتریان) امکان‌پذیر است.");
      setStep("phone"); setRegToken("");
      return;
    }
    saveSession({ token: res.token, user: { ...res.user, role: primaryRole(res.user.roles) } }, true);
    onDone?.(res.user);
  };

  const sendCode = () => run(async () => {
    const p = normalizePhone(phone);
    if (!/^09\d{9}$/.test(p)) { setError("شماره موبایل را درست وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)."); return; }
    setError("");
    try {
      const res = await api.auth.sendOtp(p);
      setPhone(p);
      setCode("");
      setStep("code");
      setWait(Number(res.resend_after) || 60);
      setTimeout(() => inputRef.current?.focus(), 60);
    } catch (e) { setError(apiErrorMessage(e, "ارسال کد انجام نشد.")); }
  });

  const verify = () => run(async () => {
    const c = toLatinDigits(code).replace(/\D/g, "");
    if (c.length !== 6) { setError("کد تأیید ۶ رقم است."); return; }
    setError("");
    try {
      const res = await api.auth.verifyOtp({ phone, code: c, remember: true, device_name: device() });
      if (res.requiresRegistration) {
        // شماره‌ی جدید → همان‌جا فرم ثبت‌نام
        setRegToken(res.registrationToken || "");
        setStep("register");
        setTimeout(() => inputRef.current?.focus(), 60);
        return;
      }
      accept(res);
    } catch (e) { setError(apiErrorMessage(e, "ورود انجام نشد.")); }
  });

  const register = () => run(async () => {
    const er = {};
    if (!reg.name.trim()) er.name = "نام و نام خانوادگی را وارد کنید.";
    if (reg.address.trim().length < 8) er.address = "آدرس را کامل‌تر بنویسید.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setError("");
    const base = {
      registration_token: regToken,
      name: reg.name.trim(),
      address: reg.address.trim(),
      province_id: DEFAULT_LOCATION.province_id,
      city_id: DEFAULT_LOCATION.city_id,
      device_name: device(),
    };
    try {
      const res = await api.auth.registerCustomer(base);
      accept(res);
    } catch (e) {
      setError(apiErrorMessage(e, "ثبت‌نام انجام نشد."));
      if (e?.status === 409 || /منقضی|registration/i.test(e?.message || "")) { setStep("phone"); setRegToken(""); }
    }
  });

  const onSubmit = (e) => {
    e.preventDefault();
    if (step === "phone") sendCode();
    else if (step === "code") verify();
    else register();
  };

  const STEPS = [["phone", "شماره موبایل", Smartphone], ["code", "کد تأیید", KeyRound], ["register", "تکمیل اطلاعات", UserPlus]];
  const idx = STEPS.findIndex(([k]) => k === step);

  return (
    <div className="p-otp-modal" role="dialog" aria-modal="true" aria-labelledby="otp-title">
      <div className="p-otp-bg" onClick={() => !busy && onClose?.()} />
      <div className="p-otp-card">
        <button type="button" className="p-otp-close" onClick={() => !busy && onClose?.()} aria-label="بستن"><X size={20} /></button>

        <div className="p-otp-head">
          <span className="p-otp-ico">
            {step === "phone" ? <Smartphone size={22} /> : step === "code" ? <KeyRound size={22} /> : <UserPlus size={22} />}
          </span>
          <div>
            <h2 id="otp-title">
              {step === "phone" ? "تأیید شماره موبایل" : step === "code" ? "کد تأیید را وارد کنید" : "تکمیل ثبت‌نام"}
            </h2>
            <p>
              {step === "phone" ? "شماره‌ی موبایل خود را وارد کنید تا کد تأیید برایتان پیامک شود."
                : step === "code" ? <>کد ۶ رقمی به <b dir="ltr">{phone}</b> پیامک شد.</>
                : "این شماره هنوز ثبت نشده است. اطلاعات زیر را کامل کنید تا حساب شما ساخته شود."}
            </p>
          </div>
        </div>

        <ol className="p-otp-steps" aria-label="مراحل">
          {STEPS.map(([k, l], i) => (
            <li key={k} data-state={i < idx ? "done" : i === idx ? "now" : "todo"}>{l}</li>
          ))}
        </ol>

        <form onSubmit={onSubmit} noValidate>
          {step === "phone" && (
            <>
              <label htmlFor="otp-phone">شماره موبایل</label>
              <input ref={inputRef} id="otp-phone" className="p-input" dir="ltr" inputMode="tel" autoComplete="tel"
                placeholder="۰۹۱۲۳۴۵۶۷۸۹" value={phone}
                onChange={(e) => { setPhone(e.target.value); setError(""); }} />
            </>
          )}

          {step === "code" && (
            <>
              <label htmlFor="otp-code">کد تأیید</label>
              <input ref={inputRef} id="otp-code" className="p-input p-otp-code" dir="ltr" inputMode="numeric"
                autoComplete="one-time-code" maxLength={8} value={code}
                onChange={(e) => { setCode(e.target.value); setError(""); }} />
              <div className="p-otp-links">
                <button type="button" className="p-link" onClick={() => { setStep("phone"); setCode(""); setError(""); }}>
                  تغییر شماره
                </button>
                <button type="button" className="p-link" disabled={wait > 0 || busy} onClick={sendCode}>
                  {wait > 0 ? `ارسال دوباره تا ${wait.toLocaleString("fa-IR")} ثانیه` : "ارسال دوباره‌ی کد"}
                </button>
              </div>
            </>
          )}

          {step === "register" && (
            <>
              <label htmlFor="otp-name">نام و نام خانوادگی <i>*</i></label>
              <input ref={inputRef} id="otp-name" className="p-input" value={reg.name} onChange={setR("name")} autoComplete="name" aria-invalid={!!errors.name} />
              {errors.name && <span className="p-otp-err">{errors.name}</span>}


              <label htmlFor="otp-addr">آدرس <i>*</i></label>
              <input id="otp-addr" className="p-input" value={reg.address} onChange={setR("address")} autoComplete="street-address" aria-invalid={!!errors.address} />
              {errors.address && <span className="p-otp-err">{errors.address}</span>}

            </>
          )}

          {error && <div className="p-alert p-alert-error" role="alert"><AlertCircle size={18} />{error}</div>}

          <button type="submit" className="p-btn p-btn-primary p-btn-lg p-btn-block" disabled={busy}>
            {busy ? "لطفاً صبر کنید..."
              : step === "phone" ? "دریافت کد تأیید"
              : step === "code" ? <><CheckCircle2 size={18} /> تأیید و ادامه</>
              : <><UserPlus size={18} /> ثبت‌نام و ورود</>}
          </button>

          {step === "register" && (
            <button type="button" className="p-link p-otp-back" onClick={() => { setStep("phone"); setRegToken(""); setError(""); }}>
              تغییر شماره
            </button>
          )}

          <p className="p-otp-note"><ShieldCheck size={14} /> شماره‌ی شما فقط برای هماهنگی خدمات استفاده می‌شود.</p>
        </form>
      </div>
    </div>
  );
}