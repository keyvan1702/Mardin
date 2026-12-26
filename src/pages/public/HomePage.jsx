import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Calculator, ShieldCheck, Wrench, Award, BadgeCheck, Users, ThumbsUp, Quote, Check } from "lucide-react";
import RequestWizard from "../../component/public/RequestWizard";
import QuoteCalculator from "../../component/public/QuoteCalculator";
import Icon from "../../component/public/Icon";
import { serviceLink } from "../../component/public/ServiceList";
import useReveal from "../../hooks/useReveal";
import { SERVICES, PROCESS_STEPS, STATS, TESTIMONIALS, PHOTOS } from "../../data/siteContent";

const fa = (n, pad = 1) => Number(n || 0).toLocaleString("fa-IR", { minimumIntegerDigits: pad });
const STAT_ICONS = [Award, BadgeCheck, Users, ThumbsUp];

/* سرتیتر یکسان بخش‌ها */
function Head({ tag, title, sub, center, action }) {
  return (
    <header className={`p-sh ${center ? "p-sh-center" : ""}`}>
      <div>{tag && <span className="p-sh-tag">{tag}</span>}<h2>{title}</h2>{sub && <p>{sub}</p>}</div>
      {action}
    </header>
  );
}

export default function HomePage() {
  useReveal([]);
  return (
    <>
      {/* ───── هیرو: ثبت درخواست سه‌مرحله‌ای ───── */}
      <section className="p-h">
        <div className="p-h-photo" style={{ backgroundImage: `url(${PHOTOS.shutter})` }} aria-hidden="true" />
        <div className="p-wrap p-h-grid">
          <div className="p-h-head">
            <h1>مشکلی پیش آمده؟ <em>ما در کنارتان هستیم.</em></h1>
            <p className="lead">سریع، ساده، مطمئن</p>
          </div>
          <div className="p-h-card"><RequestWizard compact /></div>
        </div>
      </section>

      {/* ───── چرا ماردین؟ ───── */}
      <section className="p-sec p-why">
        <div className="p-wrap">
          <Head center title="چرا ماردین؟" sub="تجربه‌ای متفاوت از خدمات سریع و حرفه‌ای" />
          <div className="p-why-grid">
            {STATS.map((s, i) => {
              const I = STAT_ICONS[i % STAT_ICONS.length];
              return <div key={s.label} className="p-why-item m-reveal"><span className="p-why-ico"><I size={30} strokeWidth={1.4} /></span><b>{s.value}</b><span>{s.label}</span></div>;
            })}
          </div>
        </div>
      </section>

      {/* ───── تخصص، سرعت، اعتماد ───── */}
      <section className="p-sec p-sec-tight">
        <div className="p-wrap p-band2">
          <div className="p-band2-photo" style={{ backgroundImage: `url(${PHOTOS.workshop})` }} role="img" aria-label="تیم نصب ماردین" />
          <div className="p-band2-body">
            <span className="p-tag"><ShieldCheck size={15} /> انتخاب مطمئن صنعت کرکره برقی</span>
            <h2>ماردین، <em>راه‌کاری نوین</em> برای امنیت و آرامش شما</h2>
            <p>تولید، نصب و پشتیبانی انواع کرکره برقی، درب جکی و ریلی و سایبان با بالاترین استانداردهای کیفیت؛ همراه با گارانتی معتبر و پرونده‌ی دیجیتال QR برای هر محصول.</p>
            <ul className="p-band2-points">
              <li><span><ShieldCheck size={18} /></span><div><b>گارانتی تا ۲۴ ماه</b><small>همراه با سرویس دوره‌ای</small></div></li>
              <li><span><Wrench size={18} /></span><div><b>نصب در یک روز</b><small>بازدید رایگان در محل</small></div></li>
            </ul>
            <div className="p-hero-cta">
              <a href="#calculator" className="p-btn p-btn-primary"><Calculator size={17} /> استعلام قیمت آنلاین</a>
              <Link to="/products" className="p-btn p-btn-ghost">مشاهده محصولات <ArrowLeft size={16} /></Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───── خدمات ───── */}
      <section className="p-sec p-sec-white">
        <div className="p-wrap">
          <Head tag="خدمات ماردین" title="از فروش تا پشتیبانی در کنار شما" sub="فروش، نصب، تعمیر، تامین قطعات و مشاوره تخصصی در یک مجموعه." action={<Link to="/services" className="p-btn p-btn-ghost p-btn-sm">جزئیات همه‌ی خدمات <ArrowLeft size={15} /></Link>} />
          <ul className="p-svc-tiles">
            {SERVICES.map((s) => (
              <li key={s.key} className="m-reveal">
                <Link to={serviceLink(s.key)} className="p-svc-tile">
                  <span className="p-icon-box"><Icon name={s.icon} size={24} /></span>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                  <span className="p-svc-more">درخواست این خدمت <ArrowLeft size={14} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───── روند کار ───── */}
      <section className="p-sec">
        <div className="p-wrap">
          <Head tag="روند کار" title="چهار قدم تا تحویل نهایی" sub="فرایند ثابت و شفاف؛ در هر مرحله می‌دانید چه اتفاقی می‌افتد." />
          <div className="p-track4">
            {PROCESS_STEPS.map((st, i) => (
              <div key={st.title} className="p-t4 m-reveal">
                <span className="p-t4-no" aria-hidden="true">{fa(i + 1, 2)}</span>
                <span className="p-icon-box"><Icon name={st.icon} size={22} /></span>
                <h3>{st.title}</h3><p>{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───── استعلام قیمت آنلاین ───── */}
      <section id="calculator" className="p-sec p-sec-white">
        <div className="p-wrap m-reveal"><QuoteCalculator compact /></div>
      </section>

      {/* ───── نظر مشتریان ───── */}
      <section className="p-sec">
        <div className="p-wrap">
          <Head center tag="نظر مشتریان" title="رضایت مشتریان، افتخار ماست" />
          <div className="p-voices">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="p-voice m-reveal">
                <Quote className="p-voice-mark" size={34} aria-hidden="true" />
                <blockquote>{t.text}</blockquote>
                <figcaption><span className="p-avatar">{t.name[0]}</span><span><b>{t.name}</b><small>{t.role}</small></span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
