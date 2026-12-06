import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, ArrowLeft, Check, Briefcase } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import CtaBand from '../../component/public/CtaBand';
import usePublicData from '../../hooks/usePublicData';
import useReveal from '../../hooks/useReveal';
import { content } from '../../services/publicApi';
import { PHOTOS } from '../../data/siteContent';

const ROLE_LABEL = { technician: 'نصاب و تکنسین', learner: 'کارآموز', office: 'اداری' };
const BENEFITS = ['بیمه و حقوق منظم', 'آموزش مداوم و رشد شغلی', 'ابزار و لباس کار از طرف شرکت', 'پروژه‌ی پایدار در سراسر سال'];

export default function PublicCareers() {
  const { data: jobs } = usePublicData(() => content.jobs(), [], []);
  const [role, setRole] = useState('all');
  useReveal([jobs, role]);
  const shown = jobs.filter((j) => role === 'all' || j.role === role);

  return (
    <>
      <PageHero crumbs={[{ label: 'فرصت‌های شغلی' }]} title="با" accent="ماردین" subtitle="همکاری با تیمی که امنیت و آرامش هزاران خانه و کسب‌وکار را می‌سازد." image={PHOTOS.team}
        actions={<><Link to="/join?type=technician" className="p-btn p-btn-primary">ثبت‌نام نصاب <ArrowLeft size={16} /></Link><Link to="/join?type=learner" className="p-btn p-btn-light">ثبت‌نام هنرجو</Link></>} />
      <section className="p-section">
        <div className="p-wrap">
          <div className="p-grid p-grid-4" style={{ marginBottom: 48 }}>
            {BENEFITS.map((b) => <div key={b} className="p-card p-card-pad m-reveal" style={{ display: 'flex', gap: 12, alignItems: 'center' }}><span className="p-icon-box" style={{ width: 40, height: 40, borderRadius: 12 }}><Check size={18} /></span><b style={{ fontSize: 14 }}>{b}</b></div>)}
          </div>
          <div className="p-section-head"><div><span className="p-eyebrow">موقعیت‌های باز</span><h2 className="p-title">{shown.length.toLocaleString('fa-IR')} فرصت شغلی</h2></div>
            <div className="p-chips">{['all', 'technician', 'learner', 'office'].map((r) => <button key={r} type="button" className="p-chip" aria-pressed={role === r} onClick={() => setRole(r)}>{r === 'all' ? 'همه' : ROLE_LABEL[r]}</button>)}</div>
          </div>
          <div style={{ display: 'grid', gap: 16 }}>
            {shown.map((j) => (
              <article key={j.id} className="p-card p-card-hover p-card-pad m-reveal" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 24, alignItems: 'center' }}>
                <div className="p-icon-box p-icon-box-dark"><Briefcase size={24} /></div>
                <div style={{ display: 'grid', gap: 8 }}>
                  <h3>{j.title}</h3>
                  <div className="p-meta"><span><MapPin size={14} /> {j.city}</span><span><Clock size={14} /> {j.type}</span><span className="p-badge">{ROLE_LABEL[j.role]}</span></div>
                  <p>{j.desc}</p>
                  <ul className="p-feature-row">{j.reqs.map((r) => <li key={r} style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: 'var(--c-offwhite)', color: 'var(--c-slate)' }}>{r}</li>)}</ul>
                </div>
                {j.role === 'office'
                  ? <Link to="/contact" className="p-btn p-btn-ghost">ارسال رزومه</Link>
                  : <Link to={`/join?type=${j.role}`} className="p-btn p-btn-primary">ثبت درخواست <ArrowLeft size={16} /></Link>}
              </article>
            ))}
          </div>
          <div className="p-alert p-alert-info" style={{ marginTop: 32 }}>ثبت‌نام نصاب و هنرجو با شماره موبایل و کد تأیید انجام می‌شود؛ رزومه و عکس را همان‌جا بارگذاری می‌کنید و درخواست شما در پنل بررسی می‌شود.</div>
        </div>
      </section>
      <CtaBand title="موقعیت مناسبی پیدا نکردید؟" accent="رزومه‌ی خود را بفرستید" text="همیشه از نیروهای متخصص استقبال می‌کنیم." to="/contact" label="تماس با منابع انسانی" />
    </>
  );
}
