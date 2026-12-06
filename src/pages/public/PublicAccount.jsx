import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { LogOut, UserRound, MapPin, BriefcaseBusiness, Download, CheckCircle2, AlertCircle, Clock, XCircle, Wrench, ShieldCheck } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import Field from '../../component/public/Field';
import GeoSelect from '../../component/public/GeoSelect';
import useSessionUser from '../../hooks/useSessionUser';
import useAsyncAction from '../../hooks/useAsyncAction';
import { api, apiErrorMessage, clearSession, saveSession, getSession, isPanelAdmin } from '../../services/apiService';
import { fmtDate } from '../../utils/format';

const ROLE_FA = { customer: 'مشتری', technician: 'نصاب', learner: 'هنرجو', operator: 'اپراتور', accountant: 'حسابدار', admin: 'ادمین', 'super-admin': 'مدیر کل' };
const APPROVAL = {
  pending: { label: 'در انتظار بررسی', icon: Clock, cls: 'p-alert-info', text: 'درخواست شما ثبت شده و در صف بررسی ماردین است.' },
  approved: { label: 'تأیید شده', icon: CheckCircle2, cls: 'p-alert-ok', text: 'درخواست شما تأیید شد؛ به‌زودی با شما هماهنگ می‌کنیم.' },
  rejected: { label: 'رد شده', icon: XCircle, cls: 'p-alert-error', text: 'متأسفانه درخواست شما رد شد.' },
};

// وضعیت یک بخش: 404 یعنی هنوز ثبت نشده
const load = (fn) => fn().catch((e) => (e?.status === 404 ? null : Promise.reject(e)));

export default function PublicAccount() {
  const me = useSessionUser();
  const navigate = useNavigate();
  const { busy, run } = useAsyncAction();
  const roles = me?.roles || [];
  const isCustomer = roles.includes('customer');
  const isWorkforce = roles.includes('technician') || roles.includes('learner');

  const [name, setName] = useState(me?.name || '');
  const [customer, setCustomer] = useState({ loaded: false, data: null });
  const [addr, setAddr] = useState({ province: '', city: '', address: '' });
  const [workforce, setWorkforce] = useState({ loaded: false, data: null });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const flash = (type, text) => setMsg({ type, text });

  const refresh = useCallback(async () => {
    try {
      const [c, w] = await Promise.all([
        isCustomer ? load(() => api.profile.customer.get()) : null,
        load(() => api.profile.workforce.get()).catch(() => null),
      ]);
      setCustomer({ loaded: true, data: c });
      if (c) setAddr({ province: String(c.provinceId || ''), city: String(c.cityId || ''), address: c.address });
      setWorkforce({ loaded: true, data: w });
    } catch (e) { flash('error', apiErrorMessage(e)); }
  }, [isCustomer]);
  useEffect(() => { if (me?.token) refresh(); }, [me?.token, refresh]);

  if (!me?.token) return <Navigate to="/join" replace />;
  if (isPanelAdmin(roles)) return <Navigate to="/dashboard" replace />;

  const saveName = () => run(async () => {
    if (!name.trim()) { flash('error', 'نام را وارد کنید.'); return; }
    try {
      const u = await api.profile.update(name.trim());
      const s = getSession();
      saveSession({ token: s.token, user: { ...s, ...u, role: s.role } }, !!localStorage.getItem('mardin_auth'));
      flash('ok', 'نام شما ذخیره شد.');
    } catch (e) { flash('error', apiErrorMessage(e)); }
  });

  const saveAddress = () => run(async () => {
    if (!addr.province || !addr.city || addr.address.trim().length < 8) { flash('error', 'استان، شهر و آدرس کامل را وارد کنید.'); return; }
    try {
      const c = await api.profile.customer.save({ address: addr.address.trim(), province_id: Number(addr.province), city_id: Number(addr.city) });
      setCustomer({ loaded: true, data: c });
      flash('ok', 'آدرس شما ذخیره شد.');
    } catch (e) { flash('error', apiErrorMessage(e)); }
  });

  const logout = () => run(async () => {
    try { await api.auth.logout(); } catch { /* حتی اگر توکن باطل شده بود خارج می‌شویم */ }
    clearSession();
    navigate('/', { replace: true });
  });

  const download = (kind) => run(async () => { try { await api.profile.workforce.download(kind); } catch (e) { flash('error', apiErrorMessage(e)); } });
  const w = workforce.data;
  const ap = w && APPROVAL[w.approvalStatus];

  return (
    <>
      <PageHero crumbs={[{ label: 'حساب کاربری' }]} title="حساب" accent="کاربری" subtitle="اطلاعات حساب، آدرس و وضعیت درخواست‌های شما." />
      <section className="p-section" style={{ paddingTop: 40 }}>
        <div className="p-wrap">
          {msg.text && <div className={`p-alert ${msg.type === 'ok' ? 'p-alert-ok' : 'p-alert-error'}`} role="status" style={{ marginBottom: 20 }}>{msg.type === 'ok' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}{msg.text}</div>}
          <div className="p-account">
            <aside className="p-card p-profile-card">
              <div className="p-avatar">{(me.name || '؟')[0]}</div>
              <h2 style={{ fontSize: 18, fontWeight: 900 }}>{me.name || 'کاربر ماردین'}</h2>
              <p className="p-hint" dir="ltr">{me.phone}</p>
              <div className="p-feature-row" style={{ justifyContent: 'center' }}>{roles.map((r) => <span key={r}>{ROLE_FA[r] || r}</span>)}</div>
              <div style={{ display: 'grid', gap: 10, marginTop: 22 }}>
                <Link to="/request" className="p-btn p-btn-primary p-btn-sm"><Wrench size={15} /> ثبت درخواست خدمات</Link>
                <Link to="/warranty" className="p-btn p-btn-ghost p-btn-sm"><ShieldCheck size={15} /> استعلام گارانتی</Link>
                <button type="button" className="p-btn p-btn-ghost p-btn-sm" onClick={logout} disabled={busy}><LogOut size={15} /> خروج از حساب</button>
              </div>
            </aside>

            <div style={{ display: 'grid', gap: 24 }}>
              <div className="p-card p-card-pad" style={{ display: 'grid', gap: 16 }}>
                <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><UserRound size={20} /> اطلاعات شخصی</h3>
                <div className="p-form-row">
                  <Field label="نام و نام خانوادگی" htmlFor="a-name"><input id="a-name" className="p-input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
                  <Field label="شماره موبایل" htmlFor="a-phone" hint="تغییر شماره از پنل مدیریت یا پشتیبانی"><input id="a-phone" className="p-input" dir="ltr" value={me.phone || ''} readOnly /></Field>
                </div>
                <button type="button" className="p-btn p-btn-dark p-btn-sm" style={{ justifySelf: 'start' }} onClick={saveName} disabled={busy || name.trim() === me.name}>ذخیره‌ی نام</button>
              </div>

              {isCustomer && (
                <div className="p-card p-card-pad" style={{ display: 'grid', gap: 16 }}>
                  <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><MapPin size={20} /> آدرس</h3>
                  {!customer.loaded ? <p className="p-hint">در حال دریافت...</p> : (
                    <>
                      {!customer.data && <div className="p-alert p-alert-info">هنوز آدرسی ثبت نکرده‌اید؛ ثبت آدرس، ثبت درخواست‌ها را سریع‌تر می‌کند.</div>}
                      <GeoSelect province={addr.province} city={addr.city} onProvince={(v) => setAddr((a) => ({ ...a, province: v }))} onCity={(v) => setAddr((a) => ({ ...a, city: v }))} />
                      <Field label="آدرس کامل" htmlFor="a-addr"><input id="a-addr" className="p-input" value={addr.address} onChange={(e) => setAddr((a) => ({ ...a, address: e.target.value }))} /></Field>
                      <button type="button" className="p-btn p-btn-dark p-btn-sm" style={{ justifySelf: 'start' }} onClick={saveAddress} disabled={busy}>ذخیره‌ی آدرس</button>
                    </>
                  )}
                </div>
              )}

              {(isWorkforce || w) && (
                <div className="p-card p-card-pad" style={{ display: 'grid', gap: 16 }}>
                  <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><BriefcaseBusiness size={20} /> درخواست همکاری</h3>
                  {!workforce.loaded ? <p className="p-hint">در حال دریافت...</p> : !w ? <p className="p-hint">درخواست همکاری ثبت نشده است.</p> : (
                    <>
                      <div className={`p-alert ${ap.cls}`}><ap.icon size={18} /><span><b>{ap.label}</b> — {ap.text}{w.approvalStatus === 'rejected' && w.rejectionReason ? ` دلیل: ${w.rejectionReason}` : ''}</span></div>
                      <dl className="p-kv">
                        <div><dt>نقش درخواستی</dt><dd>{ROLE_FA[w.requestedRole] || w.requestedRole}</dd></div>
                        <div><dt>تاریخ تولد</dt><dd>{w.birthDate ? fmtDate(w.birthDate) : '—'}</dd></div>
                        <div><dt>محل سکونت</dt><dd>{[w.province, w.city].filter(Boolean).join('، ') || '—'}</dd></div>
                        <div><dt>گواهینامه</dt><dd>{w.hasDrivingLicense == null ? '—' : w.hasDrivingLicense ? 'دارد' : 'ندارد'}</dd></div>
                      </dl>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <button type="button" className="p-btn p-btn-ghost p-btn-sm" onClick={() => download('cv')} disabled={busy}><Download size={15} /> رزومه‌ی من</button>
                        <button type="button" className="p-btn p-btn-ghost p-btn-sm" onClick={() => download('photo')} disabled={busy}><Download size={15} /> عکس من</button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
