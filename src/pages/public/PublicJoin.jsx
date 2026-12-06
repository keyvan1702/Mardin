import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Smartphone, KeyRound, UserPlus, CheckCircle2, AlertCircle, ArrowRight, Upload, ShieldCheck } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import Field from '../../component/public/Field';
import GeoSelect from '../../component/public/GeoSelect';
import useSessionUser from '../../hooks/useSessionUser';
import useAsyncAction from '../../hooks/useAsyncAction';
import { api, apiErrorMessage, saveSession, primaryRole, isPanelAdmin } from '../../services/apiService';
import { normalizePhone } from '../../component/Login';
import { toLatinDigits } from '../../utils/format';

const TYPES = [
  { key: 'customer', label: 'مشتری', hint: 'ثبت درخواست خدمات و پیگیری' },
  { key: 'technician', label: 'نصاب', hint: 'همکاری در نصب و تعمیر' },
  { key: 'learner', label: 'هنرجو', hint: 'شرکت در دوره‌های آموزشی' },
];
const MB = 1024 * 1024;
const device = () => `سایت ماردین - ${/Mobile|Android|iPhone/.test(navigator.userAgent) ? 'موبایل' : 'دسکتاپ'}`;

function FilePick({ id, label, accept, file, onChange, hint, required, error }) {
  return (
    <Field label={label} htmlFor={id} required={required} hint={hint} error={error}>
      <label className="p-file" htmlFor={id}>
        <Upload size={18} />
        <span>{file ? <strong>{file.name}</strong> : 'انتخاب فایل'}</span>
        <input id={id} type="file" accept={accept} onChange={(e) => onChange(e.target.files?.[0] || null)} />
      </label>
    </Field>
  );
}

/**
 * ورود/ثبت‌نام عمومی با موبایل (کاملاً روی API):
 * POST /auth/otp/send ← /auth/otp/verify ← (موبایل جدید) /auth/otp/register/{customer|learner|technician}
 */
export default function PublicJoin() {
  const me = useSessionUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { busy, run } = useAsyncAction();

  const [step, setStep] = useState('phone'); // phone | code | register
  const [type, setType] = useState(TYPES.some((t) => t.key === params.get('type')) ? params.get('type') : 'customer');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [regToken, setRegToken] = useState('');
  const [wait, setWait] = useState(0);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [reg, setReg] = useState({ name: '', email: '', birth_date: '', has_driving_license: false, province: '', city: '', address: '' });
  const [cv, setCv] = useState(null);
  const [photo, setPhoto] = useState(null);
  const setR = (k) => (e) => { setReg((r) => ({ ...r, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })); setErrors((x) => ({ ...x, [k]: '' })); };

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (me?.token) return <Navigate to={isPanelAdmin(me.roles) ? '/dashboard' : '/account'} replace />;

  const finish = (res) => {
    saveSession({ token: res.token, user: { ...res.user, role: primaryRole(res.user.roles) } }, remember);
    navigate(isPanelAdmin(res.user.roles) ? '/dashboard' : '/account', { replace: true });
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
    if (!reg.province) er.province = 'استان را انتخاب کنید.';
    if (!reg.city) er.city = 'شهر را انتخاب کنید.';
    if (reg.address.trim().length < 8) er.address = 'آدرس را کامل‌تر بنویسید.';
    if (type !== 'customer') {
      if (!reg.birth_date) er.birth_date = 'تاریخ تولد را وارد کنید.';
      if (!cv) er.cv = 'رزومه الزامی است.'; else if (cv.size > 10 * MB) er.cv = 'حجم رزومه نباید بیشتر از ۱۰ مگابایت باشد.';
      if (!photo) er.photo = 'عکس پرسنلی الزامی است.'; else if (photo.size > 5 * MB) er.photo = 'حجم عکس نباید بیشتر از ۵ مگابایت باشد.';
      if (reg.email && !/^\S+@\S+\.\S+$/.test(reg.email)) er.email = 'ایمیل معتبر نیست.';
    }
    setErrors(er);
    if (Object.keys(er).length) return;
    setError('');
    const base = { registration_token: regToken, name: reg.name.trim(), address: reg.address.trim(), province_id: Number(reg.province), city_id: Number(reg.city), device_name: device() };
    try {
      const res = type === 'customer'
        ? await api.auth.registerCustomer(base)
        : await api.auth.registerWorkforce(type, { ...base, email: reg.email, birth_date: reg.birth_date, has_driving_license: reg.has_driving_license, cv, photo });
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
                <Field label="می‌خواهم ثبت‌نام کنم به عنوان" hint="برای شماره‌های جدید استفاده می‌شود؛ اگر قبلاً ثبت‌نام کرده‌اید نیازی نیست.">
                  <div className="p-segment" role="group">{TYPES.map((t) => <button key={t.key} type="button" aria-pressed={type === t.key} onClick={() => setType(t.key)}>{t.label}</button>)}</div>
                </Field>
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
                <div><h2>تکمیل ثبت‌نام {TYPES.find((t) => t.key === type).label}</h2><p>این شماره هنوز ثبت نشده است. اطلاعات زیر را کامل کنید.</p></div>
                <div className="p-segment" role="group" aria-label="نوع حساب">{TYPES.map((t) => <button key={t.key} type="button" aria-pressed={type === t.key} onClick={() => setType(t.key)}>{t.label}</button>)}</div>
                <Field label="نام و نام خانوادگی" htmlFor="j-name" required error={errors.name}><input id="j-name" className="p-input" value={reg.name} onChange={setR('name')} autoComplete="name" aria-invalid={!!errors.name} /></Field>
                {type !== 'customer' && (
                  <div className="p-form-row">
                    <Field label="تاریخ تولد" htmlFor="j-birth" required error={errors.birth_date}><input id="j-birth" type="date" className="p-input" value={reg.birth_date} max={new Date().toISOString().slice(0, 10)} onChange={setR('birth_date')} /></Field>
                    <Field label="ایمیل" htmlFor="j-email" error={errors.email}><input id="j-email" type="email" className="p-input" dir="ltr" value={reg.email} onChange={setR('email')} /></Field>
                  </div>
                )}
                <GeoSelect province={reg.province} city={reg.city} onProvince={(v) => setReg((r) => ({ ...r, province: v }))} onCity={(v) => { setReg((r) => ({ ...r, city: v })); setErrors((x) => ({ ...x, city: '' })); }} errors={errors} />
                <Field label="آدرس" htmlFor="j-addr" required error={errors.address}><input id="j-addr" className="p-input" value={reg.address} onChange={setR('address')} aria-invalid={!!errors.address} /></Field>
                {type !== 'customer' && (
                  <>
                    <label className="p-check"><input type="checkbox" checked={reg.has_driving_license} onChange={setR('has_driving_license')} /> گواهینامه‌ی رانندگی دارم</label>
                    <FilePick id="j-cv" label="رزومه" accept=".pdf,.doc,.docx" file={cv} onChange={setCv} required hint="PDF یا Word تا ۱۰ مگابایت" error={errors.cv} />
                    <FilePick id="j-photo" label="عکس پرسنلی" accept="image/jpeg,image/png,image/webp" file={photo} onChange={setPhoto} required hint="JPEG، PNG یا WebP تا ۵ مگابایت" error={errors.photo} />
                    <div className="p-alert p-alert-info"><ShieldCheck size={18} /> درخواست همکاری شما پس از بررسی ماردین تأیید می‌شود؛ وضعیت آن را در حساب کاربری می‌بینید.</div>
                  </>
                )}
              </div>
            )}

            {error && <div className="p-alert p-alert-error" role="alert" style={{ marginTop: 16 }}><AlertCircle size={18} />{error}</div>}
            <button type="submit" className="p-btn p-btn-primary p-btn-lg p-btn-block" disabled={busy} style={{ marginTop: 20 }}>
              {busy ? 'لطفاً صبر کنید...' : step === 'phone' ? 'دریافت کد تأیید' : step === 'code' ? 'تأیید و ادامه' : <><CheckCircle2 size={18} /> ثبت‌نام و ورود</>}
            </button>
            <p className="p-hint" style={{ textAlign: 'center', marginTop: 14 }}>مدیر سیستم هستید؟ <Link to="/login" className="p-link">ورود به پنل مدیریت</Link></p>
          </form>
        </div>
      </section>
    </>
  );
}
