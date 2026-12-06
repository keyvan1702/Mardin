import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LuPhone, LuLogIn, LuArrowRight, LuMessageSquareText } from "react-icons/lu";
import Logo from "./Logo";
import { useToast } from "./ToastContext";
import useAsyncAction from "../hooks/useAsyncAction";
import {
  api, apiErrorMessage, getSession, saveSession, clearSession, isPanelAdmin, primaryRole,
} from "../services/apiService";
import { logActivity } from "../services/actions";
import { toLatinDigits, toFaDigits } from "../utils/format";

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
        setWait(Number(res.resend_after) || 60);
        toast.info("کد تأیید برای شما پیامک شد");
      } catch (err) {
        setError(apiErrorMessage(err));
      }
    });

  const verify = () =>
    run(async () => {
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
        navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
      } catch (err) {
        setError(apiErrorMessage(err, "ورود انجام نشد. دوباره تلاش کنید."));
      }
    });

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
    <main className="loginpage">
      <aside className="loginaside">
        <div className="loginasidebrand">
          <Logo size={44} />
          <span>ماردین</span>
        </div>
        <div className="loginasidetext">
          <h2>درخواست‌ها، نصاب‌ها و ورکشاپ‌ها در یک پنل</h2>
          <p>وارد شوید و کارهای امروز را ببینید.</p>
        </div>
      </aside>

      <div className="loginpanel">
        <form className="logincard" onSubmit={onSubmit} noValidate>
          <div className="loginbrand">
            <h1 className="logintitle">{step === "phone" ? "ورود به پنل" : "کد تأیید را وارد کنید"}</h1>
            <p className="loginsub">
              {step === "phone" ? "شماره موبایل خود را وارد کنید تا کد تأیید برایتان پیامک شود." : `کد ۶ رقمی به ${toFaDigits(phone)} پیامک شد.`}
            </p>
          </div>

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
              <label className="field">
                <span className="fieldlabel">کد تأیید</span>
                <span className="fieldbox">
                  <LuMessageSquareText className="fieldicon" />
                  <input
                    value={code}
                    onChange={(e) => setCode(toLatinDigits(e.target.value).replace(/\D/g, "").slice(0, 6))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    dir="ltr"
                    placeholder="------"
                    className="otpinput"
                    maxLength={6}
                  />
                </span>
              </label>

              <label className="checkrow">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                <span>مرا به خاطر بسپار (۳۰ روز)</span>
              </label>

              <div className="otpactions">
                <button type="button" className="textlink" onClick={backToPhone}>
                  <LuArrowRight /> ویرایش شماره
                </button>
                {wait > 0 ? (
                  <span className="muted">ارسال دوباره تا {toFaDigits(wait)} ثانیه‌ی دیگر</span>
                ) : (
                  <button type="button" className="textlink" onClick={sendCode} disabled={busy}>
                    ارسال دوباره‌ی کد
                  </button>
                )}
              </div>
            </>
          )}

          {error && (
            <p className="formerror" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btnprimary btnblock" disabled={busy}>
            <LuLogIn />
            {busy ? "لطفاً صبر کنید..." : step === "phone" ? "دریافت کد تأیید" : "ورود"}
          </button>

          {import.meta.env.DEV && step === "code" && (
            <p className="loginhint">
              در حالت <code>SMS_DRIVER=fake</code> کد تأیید <code>123456</code> است.
            </p>
          )}
        </form>
      </div>
    </main>
  );
};

export default Login;
