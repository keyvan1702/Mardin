import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, BookOpen, ArrowLeft, Check } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import CtaBand from '../../component/public/CtaBand';
import Icon from '../../component/public/Icon';
import useReveal from '../../hooks/useReveal';
import { Media } from '../../component/public/Img';
import { STATS, VALUES, MILESTONES, TESTIMONIALS, PHOTOS } from '../../data/siteContent';

export default function PublicAbout() {
  useReveal();
  return (
    <>
      <PageHero
        crumbs={[{ label: 'درباره ما' }]}
        title="درباره"
        accent="ماردین"
        subtitle="با سال‌ها تجربه در صنعت کرکره برقی، می‌کوشیم با بهترین محصولات و خدمات، امنیت و آرامش را به خانه و کسب‌وکار شما هدیه دهیم."
        image={PHOTOS.team}
      />

      <section className="p-section">
        <div className="p-wrap">
          <div className="p-grid p-grid-2" style={{ gap: 48, alignItems: 'center' }}>
            <div className="m-reveal">
              <span className="p-eyebrow">داستان ما</span>
              <h2 className="p-title" style={{ marginBottom: 16 }}>از یک کارگاه کوچک تا شبکه‌ی سراسری</h2>
              <p style={{ color: 'var(--p-muted)', lineHeight: 2.1, marginBottom: 14 }}>ماردین کار خود را با هدف ارائه‌ی راهکارهای نوین برای امنیت اماکن مسکونی و تجاری آغاز کرد. با تکیه بر دانش فنی و تیم متخصص، در مدت کوتاهی به یکی از برندهای پیشرو این صنعت تبدیل شدیم.</p>
              <p style={{ color: 'var(--p-muted)', lineHeight: 2.1, marginBottom: 20 }}>امروز افتخار ما اجرای هزاران پروژه‌ی موفق در سراسر کشور و رضایت مشتریانی است که سال‌هاست با ما همراه‌اند.</p>
              <ul className="p-checks">
                <li><Check size={16} /> تولید و نصب با تیم خودی</li>
                <li><Check size={16} /> پرونده‌ی دیجیتال QR برای هر محصول</li>
                <li><Check size={16} /> شبکه‌ی نصابان در بیشتر استان‌ها</li>
              </ul>
            </div>
            <div className="m-reveal" style={{ position: 'relative' }}>
              <div className="p-media p-ratio-4-3" style={{ borderRadius: 'var(--p-r-xl)', boxShadow: 'var(--p-sh-lg)' }}><Media src={PHOTOS.workshop} alt="کارگاه ماردین" /></div>
              <div className="p-card" style={{ position: 'absolute', bottom: -24, insetInlineStart: -16, padding: '16px 22px', boxShadow: 'var(--shadow-lg)' }}>
                <b style={{ fontSize: 28, fontWeight: 900, color: 'var(--c-yellow-dark)' }}>۱۵+</b><br /><span className="p-hint">سال تجربه‌ی تخصصی</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="p-section p-section-dark">
        <div className="p-wrap"><div className="p-stats">{STATS.map((s) => <div key={s.label} className="p-stat m-reveal"><b>{s.value}</b><span style={{ color: 'var(--c-titanium)' }}>{s.label}</span></div>)}</div></div>
      </section>

      <section className="p-section">
        <div className="p-wrap">
          <div className="p-section-head p-center" style={{ display: 'block' }}><span className="p-eyebrow">ارزش‌های ما</span><h2 className="p-title">آنچه ماردین را متمایز می‌کند</h2></div>
          <div className="p-grid p-grid-4">
            {VALUES.map((v) => (
              <div key={v.title} className="p-card p-card-hover p-card-pad m-reveal" style={{ display: 'grid', gap: 14, justifyItems: 'start' }}>
                <div className="p-icon-box"><Icon name={v.icon} /></div><h3>{v.title}</h3><p>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="p-section p-section-alt">
        <div className="p-wrap">
          <div className="p-grid p-grid-2" style={{ gap: 56, alignItems: 'start' }}>
            <div>
              <span className="p-eyebrow">مسیر ما</span><h2 className="p-title" style={{ marginBottom: 28 }}>نقاط عطف ماردین</h2>
              <ol className="p-timeline">{MILESTONES.map((m) => <li key={m.year} className="m-reveal"><b>{m.year}</b><span>{m.text}</span></li>)}</ol>
            </div>
            <div style={{ display: 'grid', gap: 16 }}>
              <span className="p-eyebrow">نظر مشتریان</span>
              {TESTIMONIALS.slice(0, 2).map((t) => (
                <figure key={t.name} className="p-card p-quote m-reveal" style={{ margin: 0 }}>
                  <blockquote>{t.text}</blockquote>
                  <figcaption className="p-person"><span className="p-avatar">{t.name[0]}</span><span><b>{t.name}</b><span>{t.role}</span></span></figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="p-section">
        <div className="p-wrap">
          <div className="p-grid p-grid-2">
            <div className="p-cta" style={{ padding: 36 }}>
              <div style={{ display: 'grid', gap: 12 }}>
                <Briefcase size={32} color="var(--c-yellow)" /><h2 style={{ fontSize: 22 }}>فرصت‌های شغلی</h2>
                <p>به دنبال نیروهای متخصص و باانگیزه برای نصب، تعمیر و پشتیبانی هستیم.</p>
                <Link to="/careers" className="p-btn p-btn-primary" style={{ alignSelf: 'flex-start' }}>مشاهده‌ی فرصت‌ها <ArrowLeft size={16} /></Link>
              </div>
            </div>
            <div className="p-card p-card-pad" style={{ display: 'grid', gap: 12, alignContent: 'center' }}>
              <BookOpen size={32} color="var(--c-slate)" /><h2 style={{ fontSize: 22, fontWeight: 900 }}>دوره‌های آموزشی</h2>
              <p>دوره‌های عملی نصب و تعمیر برای نصابان و علاقه‌مندان ورود به این صنعت.</p>
              <Link to="/courses" className="p-btn p-btn-dark" style={{ alignSelf: 'flex-start' }}>مشاهده‌ی دوره‌ها <ArrowLeft size={16} /></Link>
            </div>
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
