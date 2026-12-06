import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Send, CheckCircle2, AlertCircle, Phone, Clock, ShieldCheck } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import Field from '../../component/public/Field';
import GeoSelect from '../../component/public/GeoSelect';
import useSessionUser from '../../hooks/useSessionUser';
import { submitInquiry } from '../../services/publicApi';
import { geo } from '../../services/geo';
import { normalizePhone } from '../../component/Login';
import { SERVICE_TYPES, SITE, PROCESS_STEPS } from '../../data/siteContent';

export default function PublicRequest() {
  const [params] = useSearchParams();
  const me = useSessionUser();
  const [form, setForm] = useState({
    type: SERVICE_TYPES.some((t) => t.value === params.get('type')) ? params.get('type') : 'install',
    name: me?.name || '', phone: me?.phone || '', province: '', city: '', address: '',
    code: params.get('code') || '', description: '', urgent: false,
  });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ ref: '', error: '' });
  const set = (k) => (e) => { const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value; setForm((f) => ({ ...f, [k]: v })); setErrors((x) => ({ ...x, [k]: '' })); };

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'نام را وارد کنید.';
    if (!/^09\d{9}$/.test(normalizePhone(form.phone))) er.phone = 'شماره موبایل معتبر نیست.';
    if (!form.province) er.province = 'استان را انتخاب کنید.';
    if (!form.city) er.city = 'شهر را انتخاب کنید.';
    if (form.address.trim().length < 8) er.address = 'آدرس را کامل‌تر بنویسید.';
    setErrors(er);
    if (Object.keys(er).length) return;
    try {
      const row = submitInquiry('service', {
        ...form, phone: normalizePhone(form.phone),
        province: geo.provinceName(form.province), city: geo.cityName(form.province, form.city),
        service: SERVICE_TYPES.find((t) => t.value === form.type)?.label,
        priority: form.urgent ? 'urgent' : 'normal', userId: me?.id || null,
      });
      setState({ ref: row.ref, error: '' });
    } catch (err) { setState({ ref: '', error: err.message }); }
  };

  return (
    <>
      <PageHero crumbs={[{ label: 'ثبت درخواست خدمات' }]} title="ثبت درخواست" accent="خدمات" subtitle="مشاوره، نصب، تعمیر یا سرویس دوره‌ای؛ فرم را تکمیل کنید تا کارشناسان ماردین با شما هماهنگ کنند." />
      <section className="p-section" style={{ paddingTop: 48 }}>
        <div className="p-wrap">
          <div className="p-grid" style={{ gridTemplateColumns: '1.5fr 1fr', gap: 32, alignItems: 'start' }}>
            {state.ref ? (
              <div className="p-form-card" style={{ textAlign: 'center' }}>
                <CheckCircle2 size={56} color="#16703a" style={{ margin: '0 auto 16px' }} />
                <h2>درخواست شما ثبت شد</h2>
                <p>کد پیگیری: <b dir="ltr" style={{ fontSize: 20 }}>{state.ref}</b></p>
                <p>کارشناسان ما در ساعات کاری با شماره‌ی {form.phone} تماس می‌گیرند.</p>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link to="/" className="p-btn p-btn-dark">بازگشت به صفحه اصلی</Link>
                  <button type="button" className="p-btn p-btn-ghost" onClick={() => { setState({ ref: '', error: '' }); setForm((f) => ({ ...f, description: '', address: '' })); }}>ثبت درخواست دیگر</button>
                </div>
              </div>
            ) : (
              <form className="p-form-card" onSubmit={submit} noValidate>
                <h2>اطلاعات درخواست</h2>
                <p>فیلدهای ستاره‌دار الزامی‌اند.</p>
                <div className="p-form">
                  <Field label="نوع خدمت" htmlFor="r-type" required>
                    <select id="r-type" className="p-select" value={form.type} onChange={set('type')}>{SERVICE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
                  </Field>
                  <div className="p-form-row">
                    <Field label="نام و نام خانوادگی" htmlFor="r-name" required error={errors.name}><input id="r-name" className="p-input" value={form.name} onChange={set('name')} autoComplete="name" aria-invalid={!!errors.name} /></Field>
                    <Field label="شماره موبایل" htmlFor="r-phone" required error={errors.phone}><input id="r-phone" className="p-input" dir="ltr" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="۰۹۱۲۳۴۵۶۷۸۹" autoComplete="tel" aria-invalid={!!errors.phone} /></Field>
                  </div>
                  <GeoSelect province={form.province} city={form.city} onProvince={(v) => setForm((f) => ({ ...f, province: v }))} onCity={(v) => { setForm((f) => ({ ...f, city: v })); setErrors((x) => ({ ...x, city: '' })); }} errors={errors} />
                  <Field label="آدرس" htmlFor="r-addr" required error={errors.address}><input id="r-addr" className="p-input" value={form.address} onChange={set('address')} autoComplete="street-address" aria-invalid={!!errors.address} /></Field>
                  {(form.type === 'repair' || form.type === 'service') && <Field label="کد محصول (اختیاری)" htmlFor="r-code" hint="کد روی برچسب QR محصول؛ مسیر تکنسین را سریع‌تر می‌کند."><input id="r-code" className="p-input" dir="ltr" value={form.code} onChange={set('code')} placeholder="MR-XXXX-XXXX" /></Field>}
                  <Field label="توضیحات" htmlFor="r-desc"><textarea id="r-desc" className="p-textarea" value={form.description} onChange={set('description')} placeholder="ابعاد، مشکل یا هر توضیح دیگری که کمک می‌کند..." /></Field>
                  <label className="p-check"><input type="checkbox" checked={form.urgent} onChange={set('urgent')} /> درخواست فوری است</label>
                  {state.error && <div className="p-alert p-alert-error" role="alert"><AlertCircle size={18} />{state.error}</div>}
                  <button type="submit" className="p-btn p-btn-primary p-btn-lg"><Send size={18} /> ثبت درخواست</button>
                </div>
              </form>
            )}

            <aside style={{ display: 'grid', gap: 20 }}>
              <div className="p-card p-card-pad" style={{ display: 'grid', gap: 14 }}>
                <h3>بعد از ثبت چه می‌شود؟</h3>
                <ol className="p-timeline" style={{ gap: 18 }}>{PROCESS_STEPS.slice(0, 3).map((s) => <li key={s.title}><b style={{ fontSize: 14 }}>{s.title}</b><span>{s.desc}</span></li>)}</ol>
              </div>
              <div className="p-card p-card-pad" style={{ display: 'grid', gap: 10 }}>
                <span className="p-icon-box"><Phone size={22} /></span>
                <h3>تماس فوری</h3>
                <a href={`tel:${SITE.phoneRaw}`} className="p-link" dir="ltr" style={{ justifySelf: 'start' }}>{SITE.phone}</a>
                <p className="p-hint"><Clock size={13} /> {SITE.hours}</p>
              </div>
              <div className="p-alert p-alert-info"><ShieldCheck size={18} /> محصول شما گارانتی دارد؟ <Link to="/warranty" className="p-link">وضعیت آن را بررسی کنید</Link></div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
