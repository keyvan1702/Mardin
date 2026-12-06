import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import Field from '../../component/public/Field';
import { submitInquiry } from '../../services/publicApi';
import { normalizePhone } from '../../component/Login';
import useReveal from '../../hooks/useReveal';
import { SITE } from '../../data/siteContent';

const INFO = [
  { icon: MapPin, title: 'آدرس دفاتر', lines: [`دفتر مرکزی: ${SITE.address}`, `شعبه‌ی دوم: ${SITE.branch}`] },
  { icon: Phone, title: 'شماره تماس', lines: [`${SITE.phone} (دفتر مرکزی)`, `${SITE.mobile} (پشتیبانی)`], href: `tel:${SITE.phoneRaw}` },
  { icon: Mail, title: 'ایمیل', lines: [SITE.email], href: `mailto:${SITE.email}` },
  { icon: Clock, title: 'ساعات کاری', lines: [SITE.hours, 'پشتیبانی اضطراری: ۲۴ ساعته'] },
];
const EMPTY = { name: '', phone: '', email: '', subject: '', message: '' };

export default function PublicContact() {
  useReveal();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ ref: '', error: '' });
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: '' })); };

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'نام را وارد کنید.';
    if (!/^09\d{9}$/.test(normalizePhone(form.phone))) er.phone = 'شماره موبایل معتبر نیست.';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'ایمیل معتبر نیست.';
    if (form.message.trim().length < 10) er.message = 'پیام حداقل ۱۰ نویسه باشد.';
    setErrors(er);
    if (Object.keys(er).length) return;
    try {
      const row = submitInquiry('contact', { ...form, phone: normalizePhone(form.phone) });
      setState({ ref: row.ref, error: '' });
      setForm(EMPTY);
    } catch (err) { setState({ ref: '', error: err.message }); }
  };

  return (
    <>
      <PageHero crumbs={[{ label: 'تماس با ما' }]} title="تماس با" accent="ماردین" subtitle="پرسش، پیشنهاد یا درخواست مشاوره دارید؟ فرم را پر کنید یا مستقیم تماس بگیرید؛ معمولاً در همان روز کاری پاسخ می‌دهیم." />
      <section className="p-section" style={{ paddingTop: 48 }}>
        <div className="p-wrap">
          <div className="p-grid p-grid-4" style={{ marginBottom: 40 }}>
            {INFO.map(({ icon: I, title, lines, href }) => {
              const Tag = href ? 'a' : 'div';
              return (
                <Tag key={title} {...(href ? { href } : {})} className="p-card p-card-hover p-card-pad m-reveal" style={{ display: 'grid', gap: 12 }}>
                  <div className="p-icon-box"><I size={24} /></div>
                  <h3>{title}</h3>
                  <p>{lines.map((l) => <span key={l} style={{ display: 'block' }}>{l}</span>)}</p>
                </Tag>
              );
            })}
          </div>

          <div className="p-grid" style={{ gridTemplateColumns: '1.2fr 1fr', gap: 32 }}>
            <form className="p-form-card" onSubmit={submit} noValidate>
              <h2>ارسال پیام</h2>
              <p>فیلدهای ستاره‌دار الزامی‌اند.</p>
              {state.ref ? (
                <div className="p-alert p-alert-ok" role="status"><CheckCircle2 size={18} /><span>پیام شما با کد پیگیری <b dir="ltr">{state.ref}</b> ثبت شد. به‌زودی با شما تماس می‌گیریم.</span></div>
              ) : (
                <div className="p-form">
                  <div className="p-form-row">
                    <Field label="نام و نام خانوادگی" htmlFor="ct-name" required error={errors.name}><input id="ct-name" className="p-input" value={form.name} onChange={set('name')} autoComplete="name" aria-invalid={!!errors.name} /></Field>
                    <Field label="شماره موبایل" htmlFor="ct-phone" required error={errors.phone}><input id="ct-phone" className="p-input" dir="ltr" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="۰۹۱۲۳۴۵۶۷۸۹" autoComplete="tel" aria-invalid={!!errors.phone} /></Field>
                  </div>
                  <div className="p-form-row">
                    <Field label="ایمیل" htmlFor="ct-email" error={errors.email}><input id="ct-email" type="email" className="p-input" dir="ltr" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
                    <Field label="موضوع" htmlFor="ct-subject"><input id="ct-subject" className="p-input" value={form.subject} onChange={set('subject')} /></Field>
                  </div>
                  <Field label="متن پیام" htmlFor="ct-msg" required error={errors.message}><textarea id="ct-msg" className="p-textarea" rows={5} value={form.message} onChange={set('message')} aria-invalid={!!errors.message} /></Field>
                  {state.error && <div className="p-alert p-alert-error" role="alert"><AlertCircle size={18} />{state.error}</div>}
                  <button type="submit" className="p-btn p-btn-primary p-btn-lg"><Send size={18} /> ارسال پیام</button>
                </div>
              )}
            </form>

            <div style={{ display: 'grid', gap: 20, alignContent: 'start' }}>
              <div className="p-card" style={{ overflow: 'hidden' }}>
                <iframe title="نقشه‌ی دفتر ماردین" loading="lazy" style={{ width: '100%', height: 280, border: 0 }}
                  src="https://www.openstreetmap.org/export/embed.html?bbox=51.30%2C35.66%2C51.46%2C35.76&layer=mapnik" />
                <div className="p-card-pad" style={{ padding: 20 }}><b>{SITE.address}</b><p className="p-hint" style={{ marginTop: 4 }}>برای مراجعه‌ی حضوری پیش از آمدن تماس بگیرید.</p></div>
              </div>
              <div className="p-alert p-alert-info">درخواست نصب یا تعمیر دارید؟ سریع‌تر است از صفحه‌ی <Link to="/request" className="p-link">ثبت درخواست خدمات</Link> استفاده کنید.</div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
