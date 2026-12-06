import React, { useState } from 'react';
import { MapPin, CalendarDays } from 'lucide-react';
import { Media } from '../../component/public/Img';
import PageHero from '../../component/public/PageHero';
import CtaBand from '../../component/public/CtaBand';
import usePublicData from '../../hooks/usePublicData';
import useReveal from '../../hooks/useReveal';
import { content } from '../../services/publicApi';
import { PORTFOLIO_FILTERS, STATS, PHOTOS } from '../../data/siteContent';

export default function PublicPortfolio() {
  const [type, setType] = useState('all');
  const { data: works } = usePublicData(() => content.portfolio(), [], []);
  const shown = works.filter((w) => type === 'all' || w.type === type);
  useReveal([shown.length, type]);

  return (
    <>
      <PageHero crumbs={[{ label: 'نمونه‌کارها' }]} title="نمونه‌کارهای" accent="ماردین" subtitle="بخشی از پروژه‌های تجاری، مسکونی و صنعتی که در سراسر کشور اجرا کرده‌ایم." image={PHOTOS.glass}
        meta={STATS.slice(1, 3).map((s) => <span key={s.label}><b style={{ color: 'var(--c-yellow)' }}>{s.value}</b> {s.label}</span>)} />
      <section className="p-section" style={{ paddingTop: 48 }}>
        <div className="p-wrap">
          <div className="p-toolbar"><div className="p-chips" role="group" aria-label="نوع پروژه">
            {PORTFOLIO_FILTERS.map((f) => <button key={f.key} type="button" className="p-chip" aria-pressed={type === f.key} onClick={() => setType(f.key)}>{f.label}</button>)}
          </div><span className="p-hint">{shown.length.toLocaleString('fa-IR')} پروژه</span></div>
          <div className="p-grid p-grid-3">
            {shown.map((w) => (
              <article key={w.id} className="p-work m-reveal" tabIndex={0}>
                <div className="p-media"><Media src={w.image} alt={w.title} dark /></div>
                <div className="p-work-info">
                  <span className="p-badge" style={{ marginBottom: 8 }}>{w.product}</span>
                  <h3>{w.title}</h3>
                  <p style={{ display: 'flex', gap: 14 }}><span><MapPin size={12} /> {w.city}</span><span><CalendarDays size={12} /> {w.year}</span></p>
                  <div className="p-work-more">{w.summary}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <CtaBand title="پروژه‌ی بعدی" accent="می‌تواند پروژه‌ی شما باشد" text="درباره‌ی نیاز خود با ما صحبت کنید؛ بازدید و برآورد اولیه رایگان است." />
    </>
  );
}
