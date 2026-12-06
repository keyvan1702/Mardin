import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Media } from '../../component/public/Img';
import { Search, Newspaper } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import CtaBand from '../../component/public/CtaBand';
import { PostCard } from '../../component/public/Cards';
import usePublicData from '../../hooks/usePublicData';
import useDebounced from '../../hooks/useDebounced';
import useReveal from '../../hooks/useReveal';
import { content } from '../../services/publicApi';
import { POST_CATEGORIES, PHOTOS } from '../../data/siteContent';

export default function PublicBlog() {
  const [category, setCategory] = useState('all');
  const [q, setQ] = useState('');
  const search = useDebounced(q);
  const { data: posts, loading } = usePublicData(() => content.posts({ category, q: search }), [category, search], []);
  useReveal([posts]);
  const [featured, ...rest] = posts;
  const showFeatured = featured && category === 'all' && !search;

  return (
    <>
      <PageHero crumbs={[{ label: 'اخبار و مقالات' }]} title="اخبار و" accent="مقالات" subtitle="راهنمای خرید، نکات نگهداری و تازه‌ترین اخبار ماردین از زبان کارشناسان." image={PHOTOS.office} />
      <section className="p-section" style={{ paddingTop: 48 }}>
        <div className="p-wrap">
          <div className="p-toolbar">
            <div className="p-chips" role="group" aria-label="دسته‌بندی مقالات">
              {['all', ...POST_CATEGORIES].map((c) => <button key={c} type="button" className="p-chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{c === 'all' ? 'همه' : c}</button>)}
            </div>
            <label className="p-search"><Search size={18} aria-hidden="true" /><input type="search" placeholder="جستجو در مقالات..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="جستجو در مقالات" /></label>
          </div>

          {showFeatured && (
            <article className="p-card p-card-hover m-reveal" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.2fr) minmax(0,1fr)', overflow: 'hidden', marginBottom: 32 }}>
              <Link to={`/blog/${featured.slug}`} className="p-media" style={{ minHeight: 300 }}><Media src={featured.image} alt={featured.title} /></Link>
              <div className="p-card-pad" style={{ padding: 36, display: 'grid', gap: 14, alignContent: 'center' }}>
                <span className="p-badge" style={{ justifySelf: 'start' }}>مطلب ویژه • {featured.category}</span>
                <h2 style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.7 }}>{featured.title}</h2>
                <p>{featured.excerpt}</p>
                <Link className="p-btn p-btn-dark" style={{ justifySelf: 'start' }} to={`/blog/${featured.slug}`}>خواندن مقاله</Link>
              </div>
            </article>
          )}

          {!loading && posts.length === 0 ? (
            <div className="p-empty"><Newspaper size={40} /><p>مقاله‌ای پیدا نشد.</p></div>
          ) : (
            <div className="p-grid p-grid-3">{(showFeatured ? rest : posts).map((p) => <div key={p.id} className="m-reveal"><PostCard post={p} /></div>)}</div>
          )}
        </div>
      </section>
      <CtaBand title="سوال فنی دارید؟" accent="از کارشناسان بپرسید" to="/contact" label="تماس با ما" />
    </>
  );
}
