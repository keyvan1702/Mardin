import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import CtaBand from '../../component/public/CtaBand';
import usePublicData from '../../hooks/usePublicData';
import { content } from '../../services/publicApi';
import { FAQ_GROUPS } from '../../data/siteContent';

export default function PublicFaq() {
  const { data: faqs } = usePublicData(() => content.faqs(), [], []);
  const [group, setGroup] = useState('all');
  const [q, setQ] = useState('');
  const shown = faqs.filter((f) => (group === 'all' || f.group === group) && (!q.trim() || f.q.includes(q.trim()) || f.a.includes(q.trim())));
  return (
    <>
      <PageHero crumbs={[{ label: 'سوالات متداول' }]} title="سوالات" accent="متداول" subtitle="پاسخ رایج‌ترین پرسش‌ها درباره‌ی خرید، نصب و گارانتی." />
      <section className="p-section" style={{ paddingTop: 48 }}>
        <div className="p-wrap" style={{ maxWidth: 880 }}>
          <div className="p-toolbar">
            <div className="p-chips">{[{ key: 'all', label: 'همه' }, ...FAQ_GROUPS].map((g) => <button key={g.key} type="button" className="p-chip" aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>{g.label}</button>)}</div>
            <label className="p-search"><Search size={18} /><input type="search" placeholder="جستجوی سوال..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="جستجوی سوال" /></label>
          </div>
          <div className="p-faq">{shown.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
          {shown.length === 0 && <div className="p-empty">سوالی با این عبارت پیدا نشد. <Link to="/contact" className="p-link">از ما بپرسید</Link></div>}
        </div>
      </section>
      <CtaBand title="جواب خود را پیدا نکردید؟" accent="با ما صحبت کنید" to="/contact" label="تماس با ما" />
    </>
  );
}
