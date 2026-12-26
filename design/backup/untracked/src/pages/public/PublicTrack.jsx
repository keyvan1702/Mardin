import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Check, Phone, AlertCircle } from 'lucide-react';
import { lookupInquiry } from '../../services/publicApi';
import { normalizePhone } from '../../component/Login';
import { SERVICE_FLOW, SITE } from '../../data/siteContent';

const fa = (n) => n.toLocaleString('fa-IR');
const dateFa = (iso) => { try { return new Date(iso).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }); } catch { return ''; } };

export default function PublicTrack() {
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('code') || '');
  const [phone, setPhone] = useState(params.get('phone') || '');
  const [res, setRes] = useState(null);
  const [error, setError] = useState('');

  const run = (c = code, p = phone) => {
    setError(''); setRes(null);
    try { setRes(lookupInquiry(c, normalizePhone(p))); } catch (e) { setError(e.message); }
  };
  useEffect(() => { if (params.get('code') && params.get('phone')) run(params.get('code'), params.get('phone')); /* eslint-disable-next-line */ }, []);

  return (
    <section className="p-section p-req">
      <div className="p-wrap p-req-wrap">
        <header className="p-req-head"><h1>پیگیری درخواست</h1><p>کد پیگیری و شماره‌ای که با آن درخواست داده‌اید را وارد کنید.</p></header>

        <form className="p-wiz" onSubmit={(e) => { e.preventDefault(); run(); }} noValidate>
          <div className="p-wiz-step">
            <div className="p-field"><label htmlFor="t-code">کد پیگیری</label><input id="t-code" className="p-input" dir="ltr" placeholder="RQ-123456" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" /></div>
            <div className="p-field"><label htmlFor="t-phone">شماره موبایل</label><input id="t-phone" className="p-input" dir="ltr" inputMode="tel" autoComplete="tel" placeholder="09123456789" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            {error && <p className="p-alert p-alert-error" role="alert"><AlertCircle size={18} />{error}</p>}
            <button type="submit" className="p-btn p-btn-primary p-btn-lg"><Search size={18} /> پیگیری</button>
          </div>
        </form>

        {res && (
          <div className="p-wiz p-track" role="status">
            <div className="p-wiz-step">
              <div className="p-track-top"><div><small>کد پیگیری</small><b dir="ltr">{res.ref}</b></div><div><small>خدمت</small><b>{res.service}</b></div><div><small>ثبت</small><b>{dateFa(res.createdAt)}</b></div></div>
              {res.urgent && <span className="p-badge p-badge-red" style={{ justifySelf: 'start' }}>فوری</span>}
              <ol className="p-track-steps">
                {SERVICE_FLOW.map((s, i) => (
                  <li key={s.title} data-state={i < res.stage ? 'done' : i === res.stage ? 'now' : 'todo'}>
                    <span className="p-track-dot">{i < res.stage ? <Check size={16} /> : fa(i + 1)}</span>
                    <span><b>{s.title}</b><small>{s.desc}</small></span>
                  </li>
                ))}
              </ol>
              <a href={`tel:${SITE.phoneRaw}`} className="p-btn p-btn-ghost"><Phone size={17} /> تماس با پشتیبانی</a>
            </div>
          </div>
        )}
        {!res && <p className="p-req-links"><Link to="/request">درخواست جدید ثبت کنید</Link></p>}
      </div>
    </section>
  );
}
