import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Media } from '../../component/public/Img';
import { CalendarDays, Clock, User, Link2, Check } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import CtaBand from '../../component/public/CtaBand';
import { PostCard } from '../../component/public/Cards';
import usePublicData from '../../hooks/usePublicData';
import { content } from '../../services/publicApi';

export default function PublicPost() {
  const { slug } = useParams();
  const { data: post, loading, error } = usePublicData(() => content.post(slug), [slug]);
  const more = usePublicData(() => content.posts({}), [slug], []);
  const [copied, setCopied] = useState(false);

  if (loading) return <PageHero title="در حال بارگذاری..." />;
  if (error || !post) return <PageHero crumbs={[{ label: 'مقالات', to: '/blog' }, { label: 'پیدا نشد' }]} title="مقاله پیدا نشد" actions={<Link to="/blog" className="p-btn p-btn-primary">بازگشت به مقالات</Link>} />;

  const copy = async () => { try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } };
  const others = more.data.filter((p) => p.id !== post.id).slice(0, 3);

  return (
    <>
      <PageHero crumbs={[{ label: 'مقالات', to: '/blog' }, { label: post.category }]} title={post.title}
        meta={<><span><CalendarDays size={15} /> {post.date}</span><span><Clock size={15} /> {post.readMinutes.toLocaleString('fa-IR')} دقیقه مطالعه</span><span><User size={15} /> {post.author}</span></>} />
      <section className="p-section" style={{ paddingTop: 0 }}>
        <div className="p-wrap">
          <div className="p-article-cover p-media p-ratio-16-8"><Media src={post.image} alt={post.title} /></div>
          <article className="p-article">
            <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--p-ink)' }}>{post.excerpt}</p>
            {post.body.map((para, i) => <p key={i}>{para}</p>)}
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', paddingTop: 20, borderTop: '1px solid var(--p-line)', flexWrap: 'wrap' }}>
              <span className="p-badge">{post.category}</span>
              <button type="button" className="p-btn p-btn-ghost p-btn-sm" onClick={copy}>{copied ? <><Check size={14} /> کپی شد</> : <><Link2 size={14} /> کپی لینک مقاله</>}</button>
            </div>
          </article>
        </div>
      </section>
      {others.length > 0 && (
        <section className="p-section p-section-alt"><div className="p-wrap">
          <div className="p-section-head"><div><span className="p-eyebrow">بیشتر بخوانید</span><h2 className="p-title">مقالات مرتبط</h2></div><Link to="/blog" className="p-link">همه‌ی مقالات</Link></div>
          <div className="p-grid p-grid-3">{others.map((p) => <PostCard key={p.id} post={p} />)}</div>
        </div></section>
      )}
      <CtaBand />
    </>
  );
}
