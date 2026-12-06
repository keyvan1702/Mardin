import React from 'react';
import { Link } from 'react-router-dom';
import { Media } from '../../component/public/Img';
import { Clock, Users, ArrowLeft, Check, GraduationCap } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import CtaBand from '../../component/public/CtaBand';
import usePublicData from '../../hooks/usePublicData';
import useReveal from '../../hooks/useReveal';
import { content } from '../../services/publicApi';
import { PHOTOS } from '../../data/siteContent';

const STEPS = ['ثبت‌نام با موبایل و بارگذاری رزومه', 'بررسی درخواست توسط ماردین', 'اطلاع‌رسانی زمان کلاس', 'شروع آموزش عملی در کارگاه'];

export default function PublicCourses() {
  const { data: courses } = usePublicData(() => content.courses(), [], []);
  useReveal([courses]);
  return (
    <>
      <PageHero crumbs={[{ label: 'دوره‌های آموزشی' }]} title="دوره‌های" accent="آموزشی" subtitle="مهارت نصب و تعمیر درب و کرکره برقی را از متخصصان ماردین، به‌صورت عملی و پروژه‌محور بیاموزید." image={PHOTOS.workshop}
        actions={<Link to="/join?type=learner" className="p-btn p-btn-primary">ثبت‌نام هنرجو <ArrowLeft size={16} /></Link>} />
      <section className="p-section">
        <div className="p-wrap">
          <div className="p-grid p-grid-3">
            {courses.map((c) => (
              <article key={c.id} className="p-card p-card-hover p-post m-reveal">
                <div className="p-media p-ratio-16-10"><Media src={c.image} alt={c.title} dark /></div>
                <div className="p-post-body">
                  <span className="p-badge" style={{ alignSelf: 'flex-start' }}><GraduationCap size={14} /> {c.level}</span>
                  <h3>{c.title}</h3>
                  <ul className="p-checks">{c.topics.map((t) => <li key={t}><Check size={16} />{t}</li>)}</ul>
                  <div className="p-meta" style={{ marginTop: 'auto' }}><span><Clock size={14} /> {c.duration}</span><span><Users size={14} /> ظرفیت {c.capacity.toLocaleString('fa-IR')} نفر{c.live ? ` • ثبت‌نام‌شده ${c.enrolled.toLocaleString('fa-IR')}` : ''}</span></div>
                  <div className="p-product-foot" style={{ width: '100%' }}><b>{c.price}</b>{c.full ? <span className="p-badge p-badge-red">تکمیل ظرفیت</span> : <Link to="/join?type=learner" className="p-link">ثبت‌نام <ArrowLeft size={14} /></Link>}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="p-section p-section-alt"><div className="p-wrap">
        <div className="p-section-head p-center" style={{ display: 'block' }}><span className="p-eyebrow">مراحل ثبت‌نام</span><h2 className="p-title">چگونه هنرجو شوم؟</h2></div>
        <div className="p-steps">{STEPS.map((s, i) => <div key={s} className="p-step m-reveal" data-n={(i + 1).toLocaleString('fa-IR')}><h3>{s}</h3></div>)}</div>
      </div></section>
      <CtaBand title="آماده‌ی شروع هستید؟" accent="همین حالا ثبت‌نام کنید" text="ظرفیت هر دوره محدود است." to="/join?type=learner" label="ثبت‌نام هنرجو" />
    </>
  );
}
