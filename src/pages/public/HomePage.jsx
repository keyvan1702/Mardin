import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Calculator, ShieldCheck, Wrench, Headphones, Settings, Box, Award, Quote, QrCode, ClipboardList, Phone, Briefcase, BookOpen, Images, MapPin } from "lucide-react";
import Icon from "../../component/public/Icon";
import QuoteCalculator from "../../component/public/QuoteCalculator";
import { ProductCard, PostCard } from "../../component/public/Cards";
import { Media } from "../../component/public/Img";
import usePublicData from "../../hooks/usePublicData";
import useReveal from "../../hooks/useReveal";
import { catalog, content } from "../../services/publicApi";
import { SITE, SERVICES, PROCESS_STEPS, STATS, TESTIMONIALS, FAQS } from "../../data/siteContent";

// تصویر برداری کرکره برقی؛ بدون وابستگی به عکس بیرونی
function ShutterArt() {
  const slats = Array.from({ length: 11 }, (_, i) => i);
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="تصویر کرکره برقی">
      <defs>
        <linearGradient id="sa-slat" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#3a424a" /><stop offset="1" stopColor="#262c32" /></linearGradient>
        <linearGradient id="sa-box" x1="0" x2="1"><stop offset="0" stopColor="#ffd92e" /><stop offset="1" stopColor="#e0b400" /></linearGradient>
      </defs>
      <rect x="40" y="40" width="320" height="330" rx="20" fill="#14171a" stroke="#2f363d" strokeWidth="2" />
      <rect x="62" y="96" width="276" height="256" rx="8" fill="#0c0e10" />
      {slats.map((i) => (
        <g key={i}>
          <rect x="62" y={96 + i * 22} width="276" height="20" rx="3" fill="url(#sa-slat)" />
          <rect x="62" y={96 + i * 22} width="276" height="3" rx="1.5" fill="rgba(255,255,255,.12)" />
        </g>
      ))}
      <rect x="62" y="304" width="276" height="48" rx="3" fill="#0c0e10" opacity=".0" />
      <rect x="50" y="52" width="300" height="44" rx="12" fill="url(#sa-box)" />
      <circle cx="88" cy="74" r="9" fill="#14171a" /><circle cx="88" cy="74" r="3.5" fill="#ffd92e" />
      <rect x="200" y="66" width="130" height="16" rx="8" fill="rgba(20,23,26,.2)" />
      <rect x="300" y="352" width="26" height="14" rx="4" fill="#fbcd0b" />
      <rect x="74" y="352" width="26" height="14" rx="4" fill="#fbcd0b" />
    </svg>
  );
}

const QUICK = [
  { to: "/calculator", icon: Calculator, title: "استعلام قیمت", text: "برآورد آنی هزینه" },
  { to: "/request", icon: ClipboardList, title: "ثبت درخواست", text: "نصب، تعمیر، مشاوره" },
  { to: "/warranty", icon: QrCode, title: "استعلام گارانتی", text: "با کد QR محصول" },
  { to: "/contact", icon: Phone, title: "تماس با ما", text: "پاسخگو در ساعات کاری" },
];

export default function HomePage() {
  const cats = usePublicData(() => catalog.categories(), [], { items: [] });
  const prods = usePublicData(() => catalog.products({ per_page: 4 }), [], { items: [] });
  const posts = usePublicData(() => content.posts({}), [], []);
  const works = usePublicData(() => content.portfolio(), [], []);
  useReveal([cats.data, prods.data, posts.data, works.data]);

  return (
    <>
      {/* ───── هیرو ───── */}
      <section className="p-home-hero">
        <div className="p-wrap">
          <div>
            <span className="p-pill"><ShieldCheck size={15} /> انتخاب مطمئن صنعت کرکره برقی</span>
            <h1>ماردین، <em>راه‌کاری نوین</em> برای امنیت و آرامش شما</h1>
            <p className="lead">تولید، نصب و پشتیبانی انواع کرکره برقی، درب جکی و ریلی و سایبان با بالاترین استانداردهای کیفیت؛ همراه با گارانتی معتبر و پرونده‌ی دیجیتال QR برای هر محصول.</p>
            <div className="p-hero-cta">
              <Link to="/products" className="p-btn p-btn-primary p-btn-lg">مشاهده محصولات <ArrowLeft size={18} /></Link>
              <Link to="/calculator" className="p-btn p-btn-light p-btn-lg"><Calculator size={18} /> استعلام قیمت آنلاین</Link>
            </div>
            <div className="p-hero-trust">
              {STATS.slice(0, 3).map((s) => <div key={s.label}><b>{s.value}</b><span>{s.label}</span></div>)}
            </div>
          </div>
          <div className="p-hero-art" aria-hidden="false">
            <ShutterArt />
            <div className="p-float p-float-1"><span className="p-icon-box p-icon-box-dark"><ShieldCheck size={20} /></span><span>گارانتی تا ۲۴ ماه<small>همراه با سرویس دوره‌ای</small></span></div>
            <div className="p-float p-float-2"><span className="p-icon-box"><Wrench size={20} /></span><span>نصب در یک روز<small>بازدید رایگان در محل</small></span></div>
          </div>
        </div>
      </section>

      {/* ───── دسترسی سریع ───── */}
      <section className="p-quick">
        <div className="p-wrap p-quick-grid">
          {QUICK.map(({ to, icon: I, title, text }) => (
            <Link key={to} to={to} className="p-quick-item">
              <span className="p-icon-box"><I size={24} /></span>
              <span><b>{title}</b><span>{text}</span></span>
            </Link>
          ))}
        </div>
      </section>

      {/* ───── دسته‌بندی ───── */}
      <section className="p-section">
        <div className="p-wrap">
          <div className="p-head">
            <div><span className="p-eyebrow">محصولات ماردین</span><h2 className="p-title">دسته‌بندی محصولات</h2><p className="p-sub">مجموعه‌ای کامل از درب و کرکره برقی، متناسب با هر نیاز و بودجه.</p></div>
            <Link to="/products" className="p-btn p-btn-ghost">همه‌ی محصولات <ArrowLeft size={16} /></Link>
          </div>
          <div className="p-grid p-grid-4">
            {cats.data.items.slice(0, 4).map((c) => (
              <Link key={c.id} to={`/products?category=${c.slug}`} className="p-card p-card-hover p-cat m-reveal">
                <div className="p-media"><Media src={c.image} alt={c.name} /></div>
                <div className="p-cat-body"><b>{c.name}</b><span>{c.blurb}</span></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ───── محصولات ویژه ───── */}
      {prods.data.items.length > 0 && (
        <section className="p-section p-section-alt">
          <div className="p-wrap">
            <div className="p-head">
              <div><span className="p-eyebrow">پرفروش‌ها</span><h2 className="p-title">محصولات منتخب</h2><p className="p-sub">محبوب‌ترین مدل‌ها با بهترین نسبت کیفیت به قیمت.</p></div>
              <Link to="/products" className="p-link">مشاهده همه <ArrowLeft size={14} /></Link>
            </div>
            <div className="p-grid p-grid-4">{prods.data.items.map((p) => <div key={p.id} className="m-reveal"><ProductCard product={p} /></div>)}</div>
          </div>
        </section>
      )}

      {/* ───── خدمات ───── */}
      <section className="p-section">
        <div className="p-wrap">
          <div className="p-head p-center"><span className="p-eyebrow">خدمات ماردین</span><h2 className="p-title">از فروش تا پشتیبانی در کنار شما</h2><p className="p-sub">فروش، نصب، تعمیر، تامین قطعات و مشاوره تخصصی در یک مجموعه.</p></div>
          <div className="p-grid p-grid-3">
            {SERVICES.map((s) => (
              <article key={s.key} className="p-card p-card-hover p-card-pad m-reveal" style={{ display: "grid", gap: 14, alignContent: "start" }}>
                <div className="p-icon-box"><Icon name={s.icon} size={26} /></div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </article>
            ))}
          </div>
          <p className="p-center" style={{ marginTop: 32 }}><Link to="/services" className="p-btn p-btn-ghost">جزئیات همه‌ی خدمات <ArrowLeft size={16} /></Link></p>
        </div>
      </section>

      {/* ───── روند کار ───── */}
      <section className="p-section p-section-dark">
        <div className="p-wrap">
          <div className="p-head p-center"><span className="p-eyebrow">روند کار</span><h2 className="p-title">چهار قدم تا تحویل نهایی</h2><p className="p-sub">فرایند ثابت و شفاف؛ در هر مرحله می‌دانید چه اتفاقی می‌افتد.</p></div>
          <div className="p-steps">
            {PROCESS_STEPS.map((st, i) => (
              <div key={st.title} className="p-step m-reveal" data-n={(i + 1).toLocaleString("fa-IR")}><span className="p-icon-box" style={{ background: "var(--p-yellow)" }}><Icon name={st.icon} /></span><h3>{st.title}</h3><p>{st.desc}</p></div>
            ))}
          </div>
          <div className="p-stats" style={{ marginTop: 48 }}>{STATS.map((s) => <div key={s.label} className="p-stat"><b>{s.value}</b><span>{s.label}</span></div>)}</div>
        </div>
      </section>

      {/* ───── ماشین‌حساب ───── */}
      <section className="p-section">
        <div className="p-wrap m-reveal"><QuoteCalculator compact /></div>
      </section>

      {/* ───── نمونه‌کارها ───── */}
      <section className="p-section p-section-alt">
        <div className="p-wrap">
          <div className="p-head">
            <div><span className="p-eyebrow">نمونه‌کارها</span><h2 className="p-title">پروژه‌های اجراشده</h2><p className="p-sub">آشنایی با سوابق و پروژه‌های موفق ماردین در سراسر کشور.</p></div>
            <Link to="/portfolio" className="p-btn p-btn-ghost"><Images size={16} /> همه‌ی نمونه‌کارها</Link>
          </div>
          <div className="p-grid p-grid-4">
            {works.data.slice(0, 4).map((w) => (
              <Link key={w.id} to="/portfolio" className="p-work m-reveal">
                <div className="p-media" style={{ position: "absolute", inset: 0 }}><Media src={w.image} alt={w.title} dark /></div>
                <div className="p-work-info"><h3>{w.title}</h3><p><span><MapPin size={12} /> {w.city}</span><span>{w.year}</span></p></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ───── نظر مشتریان ───── */}
      <section className="p-section">
        <div className="p-wrap">
          <div className="p-head p-center"><span className="p-eyebrow">نظر مشتریان</span><h2 className="p-title">مشتریان ما چه می‌گویند؟</h2></div>
          <div className="p-grid p-grid-3">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="p-card p-card-hover p-quote m-reveal">
                <Quote size={28} color="var(--p-yellow-d)" aria-hidden="true" />
                <blockquote>{t.text}</blockquote>
                <figcaption className="p-person"><span className="p-avatar">{t.name[0]}</span><span><b>{t.name}</b><span>{t.role}</span></span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ───── مقالات ───── */}
      {posts.data.length > 0 && (
        <section className="p-section p-section-alt">
          <div className="p-wrap">
            <div className="p-head">
              <div><span className="p-eyebrow">اخبار و مقالات</span><h2 className="p-title">آخرین مطالب آموزشی</h2><p className="p-sub">راهنمای خرید، نگهداری و تازه‌ترین اخبار ماردین.</p></div>
              <Link to="/blog" className="p-btn p-btn-ghost">همه‌ی مقالات <ArrowLeft size={16} /></Link>
            </div>
            <div className="p-grid p-grid-3">{posts.data.slice(0, 3).map((p) => <div key={p.id} className="m-reveal"><PostCard post={p} /></div>)}</div>
          </div>
        </section>
      )}

      {/* ───── سوالات و همکاری ───── */}
      <section className="p-section">
        <div className="p-wrap p-split" style={{ alignItems: "start" }}>
          <div>
            <span className="p-eyebrow">سوالات متداول</span>
            <h2 className="p-title" style={{ marginBottom: 20 }}>پاسخ پرسش‌های شما</h2>
            <div className="p-faq">{FAQS.slice(0, 5).map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
            <p style={{ marginTop: 20 }}><Link to="/faq" className="p-link">همه‌ی سوالات <ArrowLeft size={14} /></Link></p>
          </div>
          <div className="p-stack">
            <div className="p-card p-card-pad" style={{ display: "grid", gap: 12 }}>
              <span className="p-icon-box p-icon-box-dark"><Briefcase size={24} /></span>
              <h3>فرصت‌های شغلی</h3><p>به تیم نصابان و کارشناسان ماردین بپیوندید؛ ثبت‌نام آنلاین با موبایل.</p>
              <Link to="/careers" className="p-link">مشاهده فرصت‌ها <ArrowLeft size={14} /></Link>
            </div>
            <div className="p-card p-card-pad" style={{ display: "grid", gap: 12 }}>
              <span className="p-icon-box p-icon-box-dark"><BookOpen size={24} /></span>
              <h3>دوره‌های آموزشی</h3><p>مهارت نصب و تعمیر را به‌صورت عملی در کارگاه ماردین بیاموزید.</p>
              <Link to="/courses" className="p-link">مشاهده دوره‌ها <ArrowLeft size={14} /></Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───── فراخوان ───── */}
      <section className="p-section" style={{ paddingTop: 0 }}>
        <div className="p-wrap">
          <div className="p-cta">
            <div><h2>برای پروژه‌ی خود <em>مشاوره‌ی رایگان</em> بگیرید</h2><p>کارشناسان ماردین بعد از ثبت درخواست، در سریع‌ترین زمان با شما تماس می‌گیرند.</p></div>
            <div className="p-cta-actions">
              <Link to="/request" className="p-btn p-btn-primary p-btn-lg">ثبت درخواست <ArrowLeft size={18} /></Link>
              <a href={`tel:${SITE.phoneRaw}`} className="p-btn p-btn-light p-btn-lg"><Phone size={18} /> {SITE.phone}</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
