import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LuPhone, LuLogIn, LuArrowRight, LuShieldCheck, LuSun, LuMoon } from "react-icons/lu";
import Logo from "./Logo";
import { useToast } from "./ToastContext";
import { useTheme } from "./ThemeContext";
import useAsyncAction from "../hooks/useAsyncAction";
import {
  api, apiErrorMessage, getSession, saveSession, clearSession, isPanelAdmin, primaryRole,
} from "../services/apiService";
import { logActivity } from "../services/actions";
import { toLatinDigits, toFaDigits } from "../utils/format";
import { SITE } from "../data/siteContent";

/* ───────── نشست (برای بقیه‌ی برنامه) ───────── */
export const getStoredUser = getSession;
export const clearUser = clearSession;
export const saveUser = saveSession;

// 0912… ، 98912… ، +98912… و ۰۹۱۲… همه به 0912… تبدیل می‌شوند
export function normalizePhone(v) {
  let p = toLatinDigits(v).replace(/[\s\-()]/g, "");
  if (p.startsWith("+98")) p = `0${p.slice(3)}`;
  else if (p.startsWith("0098")) p = `0${p.slice(4)}`;
  else if (p.startsWith("98") && p.length === 12) p = `0${p.slice(2)}`;
  else if (p.startsWith("9") && p.length === 10) p = `0${p}`;
  return p;
}

const deviceName = () => {
  const ua = navigator.userAgent;
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Web";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `پنل ماردین - ${br} روی ${os}`;
};

/* ───────── ورودی کد ۶ رقمی: هر رقم یک خانه؛ state: idle | busy | error | ok ───────── */
function OtpInput({ value, onChange, state = "idle" }) {
  const refs = useRef([]);
  const rowRef = useRef(null);
  const valueRef = useRef(value); // آخرین مقدار؛ همان لحظه به‌روز می‌شود تا onFocus خانه‌ی بعدی مقدار کهنه نبیند
  valueRef.current = value;
  const locked = state === "busy" || state === "ok";
  const focus = (i) => refs.current[Math.max(0, Math.min(5, i))]?.focus();
  const commit = (next) => { valueRef.current = next; onChange(next); };

  // کد اشتباه: لرزش کوتاه و برگشت مکان‌نما به آخرین خانه
  useEffect(() => {
    if (state !== "error") return;
    rowRef.current?.animate?.(
      [{ transform: "translateX(0)" }, { transform: "translateX(-9px)" }, { transform: "translateX(9px)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }],
      { duration: 400, easing: "ease-out" },
    );
    focus(5);
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (i, raw) => {
    if (locked) return;
    let d = toLatinDigits(raw).replace(/\D/g, "");
    if (!d) return;
    if (value[i] && d.length === 2) d = d.replace(value[i], ""); // نوشتن روی خانه‌ی پر
    if (d.length > 1) {                                            // پیست یا پر کردن خودکار پیامک
      commit((value.slice(0, i) + d).slice(0, 6));
      focus(Math.min(i + d.length, 5));
      return;
    }
    commit(value.slice(0, i) + d + value.slice(i + 1));
    focus(i + 1);
  };

  const handleKeyDown = (i, e) => {
    if (locked) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      if (value[i]) commit(value.slice(0, i) + value.slice(i + 1));
      else if (i > 0) { commit(value.slice(0, i - 1) + value.slice(i)); focus(i - 1); }
    } else if (e.key === "ArrowLeft") { e.preventDefault(); focus(i - 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); focus(i + 1); }
  };

  return (
    <div className="otprow" ref={rowRef} data-state={state} role="group" aria-label="کد تأیید ۶ رقمی">
      {Array.from({ length: 6 }, (_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          className="otpcell"
          style={{ "--i": i }}
          value={value[i] || ""}
          data-filled={value[i] ? "true" : "false"}
          aria-label={`رقم ${toFaDigits(i + 1)}`}
          aria-invalid={state === "error" ? "true" : undefined}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={i === 0}
          dir="ltr"
          readOnly={locked}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => { if (i > valueRef.current.length) focus(valueRef.current.length); else e.target.select(); }}
        />
      ))}
    </div>
  );
}

/* حلقه‌ی شمارش معکوس برای «ارسال دوباره» */
const RING = 2 * Math.PI * 10;
const ResendRing = ({ left, total }) => (
  <svg className="resendring" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
    <circle cx="13" cy="13" r="10" className="resendring-track" />
    <circle cx="13" cy="13" r="10" className="resendring-bar" style={{ strokeDasharray: RING, strokeDashoffset: RING * (1 - left / Math.max(total, 1)) }} />
  </svg>
);

/* ───────── صفحه‌ی ورود: شماره موبایل ← کد پیامکی ───────── */
const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { busy, run } = useAsyncAction();

  const [step, setStep] = useState("phone"); // phone | code
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0); // ثانیه‌ی باقی‌مانده تا ارسال دوباره
  const [waitTotal, setWaitTotal] = useState(60);
  const [opening, setOpening] = useState(false); // کرکره بعد از ورود موفق بالا می‌رود
  const lastSubmitted = useRef("");
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const sendCode = () =>
    run(async () => {
      const p = normalizePhone(phone);
      if (!/^09\d{9}$/.test(p)) {
        setError("شماره موبایل را درست وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).");
        return;
      }
      setError("");
      try {
        const res = await api.auth.sendOtp(p);
        setPhone(p);
        setCode("");
        setStep("code");
        const w = Number(res.resend_after) || 60;
        setWait(w);
        setWaitTotal(w);
        toast.info("کد تأیید برای شما پیامک شد");
      } catch (err) {
        setError(apiErrorMessage(err));
      }
    });

  const verify = () =>
    run(async () => {
      if (opening) return;
      const c = toLatinDigits(code).replace(/\D/g, "");
      if (c.length !== 6) {
        setError("کد تأیید ۶ رقم است.");
        return;
      }
      setError("");
      try {
        const res = await api.auth.verifyOtp({ phone, code: c, remember, device_name: deviceName() });
        if (res.requiresRegistration) {
          setError("این شماره در سامانه ثبت نشده است. با مدیر کل تماس بگیرید.");
          return;
        }
        // این پنل فقط برای ادمین و مدیر کل است
        if (!isPanelAdmin(res.user.roles)) {
          setError("این پنل فقط برای مدیران است و حساب شما اجازه‌ی ورود ندارد.");
          return;
        }
        saveSession(
          { token: res.token, user: { ...res.user, role: primaryRole(res.user.roles) } },
          remember,
        );
        logActivity("auth", "ورود به پنل");
        toast.success(`خوش آمدید، ${res.user.name || "مدیر"}`);
        // کرکره بالا می‌رود و بعد وارد پنل می‌شویم
        const dest = location.state?.from?.pathname || "/dashboard";
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        setOpening(true);
        setTimeout(() => navigate(dest, { replace: true }), reduce ? 0 : 950);
      } catch (err) {
        setError(apiErrorMessage(err, "ورود انجام نشد. دوباره تلاش کنید."));
      }
    });

  // با کامل شدن ۶ رقم، کد خودکار بررسی می‌شود؛ همان کدِ ردشده دوباره ارسال نمی‌شود
  useEffect(() => {
    if (code.length < 6) { lastSubmitted.current = ""; return; }
    if (step === "code" && !busy && !opening && lastSubmitted.current !== code) {
      lastSubmitted.current = code;
      verify();
    }
  }, [code, step]); // eslint-disable-line react-hooks/exhaustive-deps

  // نور پشت کرکره دنبال نشانگر ماوس می‌آید
  const onPointerMove = (e) => {
    e.currentTarget.style.setProperty("--mx", `${e.clientX}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY}px`);
  };

  const otpState = opening ? "ok" : busy ? "busy" : error ? "error" : "idle";

  const onSubmit = (e) => {
    e.preventDefault();
    if (step === "phone") sendCode();
    else verify();
  };

  const backToPhone = () => {
    setStep("phone");
    setCode("");
    setError("");
  };

  return (
    <main className="loginpage" data-open={opening ? "true" : "false"} onPointerMove={onPointerMove}>
      {/* پشت کرکره نور زرد است؛ از شکاف بین تیغه‌ها بیرون می‌زند */}
      <div className="loginglow" aria-hidden="true" />
      <div className="loginslats" aria-hidden="true" />

      <button type="button" className="logintheme" onClick={toggleTheme} aria-label={theme === "dark" ? "حالت روشن" : "حالت تیره"}>
        {theme === "dark" ? <LuSun /> : <LuMoon />}
      </button>

      <div className="loginstage">
        <form className="logincard" onSubmit={onSubmit} noValidate>
          <div className="loginhead">
            <span className="loginlogo"><Logo size={34} /></span>
            <span className="loginname">ماردین</span>
            <div className="loginsteps" role="img" aria-label={`مرحله ${toFaDigits(step === "phone" ? 1 : 2)} از ${toFaDigits(2)}`}>
              <i data-on="true" />
              <i data-on={step === "code" ? "true" : "false"} />
            </div>
          </div>

          <div className="loginbrand">
            <h1 className="logintitle">{step === "phone" ? "ورود به پنل" : "کد تأیید را وارد کنید"}</h1>
            <p className="loginsub">
              {step === "phone" ? "شماره موبایل خود را وارد کنید تا کد تأیید برایتان پیامک شود." : `کد ۶ رقمی به ${toFaDigits(phone)} پیامک شد.`}
            </p>
          </div>

          <div className="loginstep" key={step}>
            {step === "phone" ? (
              <label className="field">
                <span className="fieldlabel">شماره موبایل</span>
                <span className="fieldbox">
                  <LuPhone className="fieldicon" />
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    inputMode="tel"
                    autoComplete="tel"
                    autoFocus
                    dir="ltr"
                    placeholder="09123456789"
                  />
                </span>
              </label>
            ) : (
              <>
                <div className="field">
                  <OtpInput value={code} onChange={(v) => { setCode(v); if (error) setError(""); }} state={otpState} />
                </div>

                <div className="otpactions">
                  <button type="button" className="textlink" onClick={backToPhone} disabled={busy || opening}>
                    <LuArrowRight /> ویرایش شماره
                  </button>
                  {wait > 0 ? (
                    <span className="resendwait">
                      <ResendRing left={wait} total={waitTotal} />
                      <span>ارسال دوباره تا {toFaDigits(wait)} ثانیه</span>
                    </span>
                  ) : (
                    <button type="button" className="textlink" onClick={sendCode} disabled={busy || opening}>
                      ارسال دوباره‌ی کد
                    </button>
                  )}
                </div>

                <label className="checkrow">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  <span>مرا به خاطر بسپار (۳۰ روز)</span>
                </label>
              </>
            )}

            {error && (
              <p className="formerror" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btnprimary btnblock" disabled={busy || opening}>
              <LuLogIn />
              {opening ? "در حال ورود..." : busy ? "لطفاً صبر کنید..." : step === "phone" ? "دریافت کد تأیید" : "ورود"}
            </button>

            {import.meta.env.DEV && step === "code" && (
              <p className="loginhint">
                در حالت <code>SMS_DRIVER=fake</code> کد تأیید <code>123456</code> است.
              </p>
            )}
          </div>

          <div className="loginfoot">
            <span><LuShieldCheck /> ورود فقط برای مدیران و ادمین‌ها</span>
            <Link to="/" className="textlink">بازگشت به سایت</Link>
          </div>
        </form>
        <p className="logincaption">{SITE.tagline}</p>
      </div>
    </main>
  );
};

export default Login;
