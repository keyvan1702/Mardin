import React, { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ShieldCheck, Search, CalendarCheck, Wrench, AlertCircle, QrCode } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import Field from '../../component/public/Field';
import { lookupWarranty } from '../../services/publicApi';
import { fmtDate } from '../../utils/format';

const STATUS = { active: { label: 'گارانتی فعال', cls: 'is-active', badge: 'p-badge-green' }, expiring: { label: 'رو به پایان', cls: 'is-expiring', badge: '' }, expired: { label: 'گارانتی پایان یافته', cls: 'is-expired', badge: 'p-badge-red' } };

export default function PublicWarranty() {
  const { code: urlCode } = useParams();
  const navigate = useNavigate();
  const [code, setCode] = useState(urlCode || '');

  let result = null; let error = '';
  if (urlCode) { try { result = lookupWarranty(urlCode); } catch (e) { error = e.message; } }

  const submit = (e) => { e.preventDefault(); if (code.trim()) navigate(`/warranty/${encodeURIComponent(code.trim().toUpperCase())}`); };
  const st = result && STATUS[result.status];
  const total = result ? result.warrantyMonths * 30 : 1;
  const used = result ? Math.min(100, Math.max(0, ((total - result.daysLeft) / total) * 100)) : 0;
  const fa = (n) => Number(n).toLocaleString('fa-IR');

  return (
    <>
      <PageHero crumbs={[{ label: 'استعلام گارانتی' }]} title="استعلام" accent="گارانتی" subtitle="کد روی برچسب QR محصول را وارد کنید تا وضعیت گارانتی و زمان سرویس بعدی را ببینید." />
      <section className="p-section" style={{ paddingTop: 48 }}>
        <div className="p-wrap" style={{ maxWidth: 780 }}>
          <form className="p-form-card" onSubmit={submit}>
            <h2><QrCode size={22} style={{ verticalAlign: 'middle' }} /> کد محصول</h2>
            <p>نمونه: <button type="button" className="p-link" onClick={() => setCode('MR-7K2Q-4F9D')} dir="ltr">MR-7K2Q-4F9D</button></p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Field htmlFor="w-code" className="" label=""><input id="w-code" className="p-input" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} placeholder="MR-XXXX-XXXX" style={{ minWidth: 240 }} /></Field>
              <button type="submit" className="p-btn p-btn-primary"><Search size={18} /> استعلام</button>
            </div>
          </form>

          {error && <div className="p-alert p-alert-error" role="alert" style={{ marginTop: 24 }}><AlertCircle size={18} />{error}</div>}

          {result && (
            <div className="p-warranty-result" style={{ marginTop: 24 }}>
              <div className={`p-warranty-top ${st.cls}`}>
                <div><b style={{ fontSize: 20 }}>{result.product}</b><p className="p-hint" dir="ltr" style={{ textAlign: 'right' }}>{result.code}</p></div>
                <span className={`p-badge ${st.badge}`}><ShieldCheck size={14} /> {st.label}</span>
              </div>
              <div style={{ padding: 28 }}>
                <dl className="p-kv">
                  <div><dt>دسته</dt><dd>{result.category}</dd></div>
                  <div><dt>تاریخ نصب</dt><dd>{fmtDate(result.installedAt)}</dd></div>
                  <div><dt>مدت گارانتی</dt><dd>{fa(result.warrantyMonths)} ماه</dd></div>
                  <div><dt>پایان گارانتی</dt><dd>{fmtDate(result.end)}</dd></div>
                  <div><dt>ثبت‌شده به نام</dt><dd>{result.customer}</dd></div>
                  <div><dt>تعداد تعمیرات ثبت‌شده</dt><dd>{fa(result.repairs)}</dd></div>
                </dl>
                <div style={{ marginTop: 18 }}>
                  <small className="p-hint">{result.daysLeft >= 0 ? `${fa(result.daysLeft)} روز تا پایان گارانتی` : `${fa(-result.daysLeft)} روز از پایان گارانتی گذشته است`}</small>
                  <div className="p-progress"><i style={{ width: `${used}%` }} /></div>
                </div>
                <div className="p-alert p-alert-info" style={{ marginTop: 20 }}><CalendarCheck size={18} /> سرویس دوره‌ای بعدی: <b>{fmtDate(result.nextService)}</b> (هر {fa(result.serviceEvery)} ماه)</div>
                <Link to={`/request?type=repair&code=${result.code}`} className="p-btn p-btn-dark" style={{ marginTop: 20 }}><Wrench size={16} /> درخواست سرویس یا تعمیر</Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
