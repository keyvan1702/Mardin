import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ShieldCheck, Search, CalendarCheck, AlertCircle, QrCode } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import Field from '../../component/public/Field';
import { lookupWarranty } from '../../services/publicApi';
import { apiErrorMessage, getSession, isPanelAdmin } from '../../services/apiService';
import useSessionUser from '../../hooks/useSessionUser';
import { installationWarranty } from '../../utils/warranty';
import { fmtDate } from '../../utils/format';

const STATUS = { active: { label: 'گارانتی فعال', cls: 'is-active', badge: 'p-badge-green' }, expiring: { label: 'رو به پایان', cls: 'is-expiring', badge: '' }, expired: { label: 'گارانتی پایان یافته', cls: 'is-expired', badge: 'p-badge-red' }, none: { label: 'بدون گارانتی', cls: '', badge: '' } };
const day = (v) => (v ? fmtDate(String(v).slice(0, 10)) : '—');

export default function PublicWarranty() {
  const { code: urlCode } = useParams();
  const navigate = useNavigate();
  const me = useSessionUser();
  const [code, setCode] = useState(urlCode || '');
  const [state, setState] = useState({ result: null, error: '', loading: false });

  useEffect(() => {
    if (!urlCode) { setState({ result: null, error: '', loading: false }); return undefined; }
    let alive = true;
    setCode(urlCode);
    setState({ result: null, error: '', loading: true });
    lookupWarranty(urlCode)
      .then((result) => alive && setState({ result, error: '', loading: false }))
      .catch((e) => alive && setState({ result: null, error: apiErrorMessage(e), loading: false }));
    return () => { alive = false; };
  }, [urlCode, me?.id]);

  const submit = (e) => { e.preventDefault(); if (code.trim()) navigate(`/warranty/${encodeURIComponent(code.trim())}`); };
  const { result, error, loading } = state;
  const file = result?.file;
  const w = file && installationWarranty(file);
  const st = w && STATUS[w.status];
  const staff = isPanelAdmin(getSession()?.roles);

  return (
    <>
      <PageHero crumbs={[{ label: 'استعلام گارانتی' }]} title="استعلام" accent="گارانتی" subtitle="کد روی برچسب QR محصول را وارد یا اسکن کنید تا پرونده‌ی نصب و گارانتی را ببینید." />
      <section className="p-section" style={{ paddingTop: 48 }}>
        <div className="p-wrap" style={{ maxWidth: 780 }}>
          <form className="p-form-card" onSubmit={submit}>
            <h2><QrCode size={22} style={{ verticalAlign: 'middle' }} /> کد محصول</h2>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Field htmlFor="w-code" className="" label=""><input id="w-code" className="p-input" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} placeholder="کد QR" style={{ minWidth: 240 }} /></Field>
              <button type="submit" className="p-btn p-btn-primary" disabled={loading}><Search size={18} /> {loading ? 'در حال استعلام...' : 'استعلام'}</button>
            </div>
          </form>

          {error && <div className="p-alert p-alert-error" role="alert" style={{ marginTop: 24 }}><AlertCircle size={18} />{error}</div>}

          {result && !file && (
            <div className="p-alert p-alert-info" style={{ marginTop: 24 }}>
              <ShieldCheck size={18} />
              {staff ? <span>این کد ثبت شده است. <Link className="p-link" to={`/dashboard/products/installations?search=${encodeURIComponent(result.code)}`}>مشاهده در پنل</Link></span>
                : result.loggedIn ? <span>این کد ثبت شده، ولی پرونده‌ی آن مربوط به حساب شما نیست.</span>
                  : <span>این کد ثبت شده است. برای دیدن پرونده <Link className="p-link" to="/join">وارد حساب خود شوید</Link> و دوباره کد را اسکن کنید.</span>}
            </div>
          )}

          {file && (
            <div className="p-warranty-result" style={{ marginTop: 24 }}>
              <div className={`p-warranty-top ${st.cls}`}>
                <div><b style={{ fontSize: 20 }}>{(file.items || []).map((i) => i.product_name).join('، ')}</b><p className="p-hint" dir="ltr" style={{ textAlign: 'right' }}>{file.code}</p></div>
                <span className={`p-badge ${st.badge}`}><ShieldCheck size={14} /> {st.label}</span>
              </div>
              <div style={{ padding: 28 }}>
                <dl className="p-kv">
                  <div><dt>تاریخ نصب</dt><dd>{day(file.installed_at)}</dd></div>
                  <div><dt>پایان گارانتی</dt><dd>{day(w.end)}</dd></div>
                  <div><dt>نصاب</dt><dd>{file.technician?.name || '—'}</dd></div>
                  <div><dt>محل نصب</dt><dd>{[file.location?.city, file.location?.address].filter(Boolean).join('، ')}</dd></div>
                  {(file.items || []).map((i) => <div key={i.product_name}><dt>گارانتی {i.product_name}</dt><dd>{i.warranty?.ends_at ? day(i.warranty.ends_at) : '—'}</dd></div>)}
                </dl>
                <Link to={`/my/request?type=repair&code=${encodeURIComponent(file.code)}`} className="p-btn p-btn-dark" style={{ marginTop: 20 }}>درخواست سرویس یا تعمیر</Link>
                {w.next && <div className="p-alert p-alert-info" style={{ marginTop: 20 }}><CalendarCheck size={18} /> سرویس دوره‌ای بعدی: <b>{day(w.next)}</b></div>}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
