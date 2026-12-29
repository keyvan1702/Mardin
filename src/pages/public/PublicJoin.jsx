import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Smartphone, KeyRound, UserPlus, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import Field from '../../component/public/Field';
import useSessionUser from '../../hooks/useSessionUser';
import useAsyncAction from '../../hooks/useAsyncAction';
import { api, apiErrorMessage, saveSession, primaryRole } from '../../services/apiService';
import { normalizePhone } from '../../component/Login';
import { toLatinDigits } from '../../utils/format';
import { DEFAULT_LOCATION } from '../../data/siteContent';

const device = () => `سایت ماردین - ${/Mobile|Android|iPhone/.test(navigator.userAgent) ? 'موبایل' : 'دسکتاپ'}`;
const NOT_ALLOWED = 'ورود از این بخش فقط برای مشتریان و نصاب‌ها امکان‌پذیر است.';

/** ورود و ثبت‌نام «کاربر» در سایت عمومی؛ نصاب، هنرجو و مدیریت از این مسیر وارد نمی‌شوند */
export default function PublicJoin() {
  const me = useSessionUser();
  const navigate = useNavigate();
  const loc = useLocation();
  const from = typeof loc.state?.from === 'string' && loc.state.from.startsWith('/my') ? loc.state.from : '/my';
  const { busy, run } = useAsyncAction();

  const [step, setStep] = useState('phone'); // phone | code | register
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [regToken, setRegToken] = useState('');
  const [wait, setWait] = useState(0);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [reg, setReg] = useState({ name: '', address: '' });
  const setR = (k) => (e) => { setReg((r) => ({ ...r, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: '' })); };

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // نصابی که مشتری نیست، به‌جای خانه‌ی پنل به مأموریت‌هایش می‌رود
  const destFor = (roles = []) => (from === '/my' && roles.includes('technician') && !roles.includes('customer') ? '/my/missions' : from);

  if (me?.token) return <Navigate to={destFor(me.roles)} replace />;

  const finish = (res) => {
    if (!(res.user?.roles || []).some((r) => r === 'customer' || r === 'technician')) { setError(NOT_ALLOWED); setStep('phone'); setRegToken(''); return; }
    saveSession({ token: res.token, user: { ...res.user, role: primaryRole(res.user.roles) } }, remember);
    navigate(destFor(res.user.roles), { replace: true });
  };

  const sendCode = () => run(async () => {
    const p = normalizePhone(phone);
    if (!/^09\d{9}$/.test(p)) { setError('شماره موبایل را درست وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).'); return; }
    setError('');
    try {
      const res = await api.auth.sendOtp(p);
      setPhone(p); setCode(''); setStep('code'); setWait(Number(res.resend_after) || 60);
    } catch (e) { setError(apiErrorMessage(e)); }
  });

  const verify = () => run(async () => {
    const c = toLatinDigits(code).replace(/\D/g, '');
    if (c.length !== 6) { setError('کد تأیید ۶ رقم است.'); return; }
    setError('');
    try {
      const res = await api.auth.verifyOtp({ phone, code: c, remember, device_name: device() });
      if (res.requiresRegistration) { setRegToken(res.registrationToken); setStep('register'); return; }
      finish(res);
    } catch (e) { setError(apiErrorMessage(e, 'ورود انجام نشد.')); }
  });

  const register = () => run(async () => {
    const er = {};
    if (!reg.name.trim()) er.name = 'نام و نام خانوادگی را وارد کنید.';
    if (reg.address.trim().length < 8) er.address = 'آدرس را کامل‌تر بنویسید.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setError('');
    try {
      const res = await api.auth.registerCustomer({
        registration_token: regToken, name: reg.name.trim(), address: reg.address.trim(),
        province_id: DEFAULT_LOCATION.province_id, city_id: DEFAULT_LOCATION.city_id, device_name: device(),
      });
      finish(res);
    } catch (e) {
      setError(apiErrorMessage(e, 'ثبت‌نام انجام نشد.'));
      if (e?.status === 409 || /منقضی|registration/i.test(e?.message || '')) { setStep('phone'); setRegToken(''); }
    }
  });

  const onSubmit = (e) => { e.preventDefault(); if (step === 'phone') sendCode(); else if (step === 'code') verify(); else register(); };
  const STEPS = [['phone', 'شماره موبایل', Smartphone], ['code', 'کد تأیید', KeyRound], ['register', 'تکمیل اطلاعات', UserPlus]];
  const idx = STEPS.findIndex(([k]) => k === step);

  return (
    <>
      <PageHero crumbs={[{ label: 'ورود / ثبت‌نام' }]} title="ورود یا" accent="ثبت‌نام" subtitle="فقط با شماره موبایل و کد پیامکی؛ بدون رمز عبور. اگر قبلاً ثبت‌نام نکرده باشید، در مرحله‌ی بعد اطلاعات را تکمیل می‌کنید." />
      <section className="p-section" style={{ paddingTop: 40 }}>
        <div className="p-wrap" style={{ maxWidth: 640 }}>
          <ol className="p-segment" style={{ marginBottom: 20 }} aria-label="مراحل">
            {STEPS.map(([k, l, I], i) => <li key={k} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, padding: '8px 4px', borderRadius: 10, fontSize: 13, fontWeight: 800, background: i === idx ? '#fff' : 'transparent', color: i <= idx ? 'var(--c-dark)' : 'var(--p-muted)', boxShadow: i === idx ? 'var(--shadow-sm)' : 'none' }} aria-current={i === idx ? 'step' : undefined}><I size={15} /> {l}</li>)}
          </ol>

          <form className="p-form-card" onSubmit={onSubmit} noValidate>
            {step === 'phone' && (
              <div className="p-form">
                <div><h2>خوش آمدید</h2><p>شماره موبایل خود را وارد کنید تا کد تأیید برایتان پیامک شود.</p></div>
                <Field label="شماره موبایل" htmlFor="j-phone" required><input id="j-phone" className="p-input" dir="ltr" inputMode="tel" autoFocus value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="۰۹۱۲۳۴۵۶۷۸۹" autoComplete="tel" /></Field>
                <label className="p-check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> مرا به خاطر بسپار</label>
              </div>
            )}

            {step === 'code' && (
              <div className="p-form">
                <div><h2>کد تأیید</h2><p>کد ۶ رقمی به <b dir="ltr">{phone}</b> پیامک شد.</p></div>
                <Field label="کد تأیید" htmlFor="j-code" required><input id="j-code" className="p-input" dir="ltr" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} style={{ textAlign: 'center', fontSize: 22, letterSpacing: 8, fontWeight: 900 }} /></Field>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <button type="button" className="p-link" onClick={() => { setStep('phone'); setError(''); }}><ArrowRight size={14} /> تغییر شماره</button>
                  <button type="button" className="p-link" disabled={wait > 0 || busy} onClick={sendCode}>{wait > 0 ? `ارسال دوباره تا ${wait.toLocaleString('fa-IR')} ثانیه` : 'ارسال دوباره‌ی کد'}</button>
                </div>
              </div>
            )}

            {step === 'register' && (
              <div className="p-form">
                <div><h2>تکمیل ثبت‌نام</h2><p>این شماره هنوز ثبت نشده است. اطلاعات زیر را کامل کنید.</p></div>
                <Field label="نام و نام خانوادگی" htmlFor="j-name" required error={errors.name}><input id="j-name" className="p-input" value={reg.name} onChange={setR('name')} autoComplete="name" aria-invalid={!!errors.name} /></Field>
                <Field label="آدرس" htmlFor="j-addr" required error={errors.address}><input id="j-addr" className="p-input" value={reg.address} onChange={setR('address')} autoComplete="street-address" aria-invalid={!!errors.address} /></Field>
              </div>
            )}

            {error && <div className="p-alert p-alert-error" role="alert" style={{ marginTop: 16 }}><AlertCircle size={18} />{error}</div>}
            <button type="submit" className="p-btn p-btn-primary p-btn-lg p-btn-block" disabled={busy} style={{ marginTop: 20 }}>
              {busy ? 'لطفاً صبر کنید...' : step === 'phone' ? 'دریافت کد تأیید' : step === 'code' ? 'تأیید و ادامه' : <><CheckCircle2 size={18} /> ثبت‌نام و ورود</>}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
