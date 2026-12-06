import React from 'react';
import { Link } from 'react-router-dom';
import { Check, ArrowLeft, MessageCircleQuestion } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import CtaBand from '../../component/public/CtaBand';
import Icon from '../../component/public/Icon';
import usePublicData from '../../hooks/usePublicData';
import useReveal from '../../hooks/useReveal';
import { content } from '../../services/publicApi';
import { SERVICES, PROCESS_STEPS, STATS, PHOTOS } from '../../data/siteContent';

export default function PublicServices() {
  const faqs = usePublicData(() => content.faqs(), [], []);
  useReveal([faqs.data]);

  return (
    <>
      <PageHero
        crumbs={[{ label: 'خدمات' }]}
        title="خدمات تخصصی"
        accent="ماردین"
        subtitle="از مشاوره و فروش تا نصب، سرویس و گارانتی؛ در تمام مراحل در کنار شما هستیم."
        image={PHOTOS.workshop}
        actions={<><Link to="/request" className="p-btn p-btn-primary">ثبت درخواست خدمات <ArrowLeft size={16} /></Link><Link to="/warranty" className="p-btn p-btn-light">استعلام گارانتی</Link></>}
      />

      <section className="p-section">
        <div className="p-wrap">
          <div className="p-section-head">
            <div><span className="p-eyebrow">آنچه ارائه می‌دهیم</span><h2 className="p-title">شش خدمت اصلی ماردین</h2><p className="p-sub">هر خدمت با استاندارد مشخص، زمان‌بندی شفاف و تیم آموزش‌دیده اجرا می‌شود.</p></div>
          </div>
          <div className="p-grid p-grid-3">
            {SERVICES.map((s) => (
              <article key={s.key} className="p-card p-card-hover p-card-pad m-reveal" style={{ display: 'grid', gap: 16 }}>
                <div className="p-icon-box"><Icon name={s.icon} size={28} /></div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
                <ul className="p-checks">{s.points.map((pt) => <li key={pt}><Check size={16} />{pt}</li>)}</ul>
                <Link to={`/request?type=${s.key === 'warranty' || s.key === 'project' ? 'consult' : s.key}`} className="p-link" style={{ marginTop: 'auto' }}>درخواست این خدمت <ArrowLeft size={14} /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="p-section p-section-dark">
        <div className="p-wrap">
          <div className="p-section-head p-center" style={{ display: 'block' }}>
            <span className="p-eyebrow">روند کار</span>
            <h2 className="p-title">چهار قدم تا تحویل نهایی</h2>
            <p className="p-sub">فرایند ثابت و شفاف؛ در هر مرحله می‌دانید چه اتفاقی می‌افتد.</p>
          </div>
          <div className="p-steps">
            {PROCESS_STEPS.map((st, i) => (
              <div key={st.title} className="p-step m-reveal" data-n={(i + 1).toLocaleString('fa-IR')}>
                <div className="p-icon-box" style={{ background: 'var(--p-yellow)' }}><Icon name={st.icon} /></div>
                <h3>{st.title}</h3>
                <p>{st.desc}</p>
              </div>
            ))}
          </div>
          <div className="p-stats" style={{ marginTop: 48 }}>
            {STATS.map((s) => <div key={s.label} className="p-stat"><b>{s.value}</b><span style={{ color: 'var(--c-titanium)' }}>{s.label}</span></div>)}
          </div>
        </div>
      </section>

      <section className="p-section">
        <div className="p-wrap" style={{ maxWidth: 880 }}>
          <div className="p-section-head p-center" style={{ display: 'block' }}>
            <span className="p-eyebrow"><MessageCircleQuestion size={16} /> پرسش‌های پرتکرار</span>
            <h2 className="p-title">پیش از ثبت درخواست بخوانید</h2>
          </div>
          <div className="p-faq">
            {faqs.data.slice(0, 5).map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
          </div>
          <p className="p-center" style={{ marginTop: 24 }}><Link to="/faq" className="p-link">همه‌ی سوالات متداول <ArrowLeft size={14} /></Link></p>
        </div>
      </section>
      <CtaBand title="برای دریافت خدمات" accent="مشاوره‌ی رایگان" />
    </>
  );
}
