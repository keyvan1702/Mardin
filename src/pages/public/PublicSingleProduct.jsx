import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Media } from '../../component/public/Img';
import { ShieldCheck, Truck, Wrench, Calculator, Phone, Check, Share2 } from 'lucide-react';
import PageHero from '../../component/public/PageHero';
import CtaBand from '../../component/public/CtaBand';
import { ProductCard } from '../../component/public/Cards';
import usePublicData from '../../hooks/usePublicData';
import useReveal from '../../hooks/useReveal';
import { catalog } from '../../services/publicApi';
import { SITE } from '../../data/siteContent';

const TABS = [['desc', 'توضیحات'], ['specs', 'مشخصات فنی'], ['warranty', 'گارانتی و خدمات']];

export default function PublicSingleProduct() {
  const { id } = useParams();
  const { data: product, loading, error } = usePublicData(() => catalog.product(id), [id]);
  const related = usePublicData(() => (product ? catalog.related(product, 3) : []), [product], []);
  const [tab, setTab] = useState('desc');
  const [main, setMain] = useState('');
  const [copied, setCopied] = useState(false);
  useReveal([related.data]);
  useEffect(() => { if (product) { setMain(product.images[0] || ''); setTab('desc'); } }, [product]);

  if (loading) return <PageHero title="در حال بارگذاری..." />;
  if (error || !product) {
    return (
      <>
        <PageHero crumbs={[{ label: 'محصولات', to: '/products' }, { label: 'پیدا نشد' }]} title="محصول پیدا نشد" subtitle="ممکن است این محصول حذف شده یا نشانی اشتباه باشد." actions={<Link to="/products" className="p-btn p-btn-primary">بازگشت به محصولات</Link>} />
      </>
    );
  }

  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* مرورگر اجازه نداد */ }
  };

  return (
    <>
      <PageHero crumbs={[{ label: 'محصولات', to: '/products' }, { label: product.categoryName, to: `/products?category=${product.categorySlug}` }, { label: product.name }]} title={product.name} subtitle={product.sub !== product.categoryName ? product.sub : ''} />

      <section className="p-section" style={{ paddingTop: 48 }}>
        <div className="p-wrap">
          <div className="p-card p-card-pad" style={{ padding: 36 }}>
            <div className="p-grid p-grid-2" style={{ gap: 48, alignItems: 'start' }}>
              <div>
                <div className="p-gallery-main p-media p-ratio-1"><Media src={main} alt={product.name} /></div>
                <div className="p-gallery-thumbs">
                  {product.images.map((img, i) => (
                    <button key={img} type="button" className={`p-thumb ${img === main ? 'is-on' : ''}`} onClick={() => setMain(img)} aria-label={`تصویر ${(i + 1).toLocaleString('fa-IR')}`}>
                      <span className="p-media"><Media src={img} alt="" /></span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gap: 20 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className="p-badge">{product.categoryName}</span>
                  {product.warrantyMonths > 0 && <span className="p-badge p-badge-green"><Check size={13} /> گارانتی {product.warrantyMonths.toLocaleString('fa-IR')} ماهه</span>}
                </div>
                {product.sku && <p className="p-hint">کد محصول: <span dir="ltr">{product.sku}</span></p>}
                <p style={{ lineHeight: 2, color: 'var(--p-muted)', fontSize: 15 }}>{product.description}</p>
                {product.features?.length > 0 && <div className="p-feature-row" style={{ margin: 0 }}>{product.features.map((f) => <span key={f}>{f}</span>)}</div>}

                <div className="p-result" style={{ margin: 0 }}>
                  <small>قیمت</small>
                  <strong style={{ fontSize: 24 }}>{product.price > 0 ? `${product.price.toLocaleString('fa-IR')} تومان` : 'استعلام قیمت'}</strong>
                  <span style={{ fontSize: 13, color: '#6d5b00' }}>قیمت نهایی بعد از بازدید و اندازه‌گیری اعلام می‌شود.</span>
                </div>

                <div className="p-trust">
                  <span><ShieldCheck size={16} /> اصالت کالا</span>
                  <span><Truck size={16} /> ارسال سریع</span>
                  <span><Wrench size={16} /> نصب تخصصی</span>
                </div>

                <div style={{ display: 'grid', gap: 10 }}>
                  <Link to="/calculator" className="p-btn p-btn-primary p-btn-lg p-btn-block"><Calculator size={20} /> محاسبه‌ی قیمت و ثبت سفارش</Link>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <a href={`tel:${SITE.phoneRaw}`} className="p-btn p-btn-ghost"><Phone size={16} /> مشاوره تلفنی</a>
                    <button type="button" className="p-btn p-btn-ghost" onClick={share}><Share2 size={16} /> {copied ? 'لینک کپی شد' : 'اشتراک‌گذاری'}</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-card" style={{ marginTop: 32, overflow: 'hidden' }}>
            <div className="p-tabs" role="tablist">
              {TABS.map(([k, l]) => <button key={k} role="tab" type="button" className="p-tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
            </div>
            <div style={{ padding: 32 }} role="tabpanel">
              {tab === 'desc' && (
                <div style={{ maxWidth: 800 }}>
                  <p style={{ lineHeight: 2.1, color: 'var(--p-muted)', marginBottom: 16 }}>{product.description}</p>
                  <p style={{ lineHeight: 2.1, color: 'var(--p-muted)' }}>این محصول با بهترین متریال و توسط متخصصان ماردین تولید و پیش از تحویل تست می‌شود. طراحی آن در برابر شرایط جوی مختلف مقاوم است و برای هر محصول یک پرونده‌ی دیجیتال QR شامل گارانتی و سابقه‌ی سرویس ثبت می‌شود.</p>
                </div>
              )}
              {tab === 'specs' && (
                <table className="p-spec-table"><tbody>
                  {Object.entries(product.specs || {}).map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}
                </tbody></table>
              )}
              {tab === 'warranty' && (
                <ul className="p-checks" style={{ maxWidth: 640 }}>
                  <li><Check size={16} /> {product.warrantyMonths > 0 ? `گارانتی ${product.warrantyMonths.toLocaleString('fa-IR')} ماهه برای قطعات و عملکرد` : 'گارانتی معتبر برای قطعات و عملکرد'}</li>
                  <li><Check size={16} /> سرویس دوره‌ای هر ۶ ماه با ثبت در پرونده‌ی QR</li>
                  <li><Check size={16} /> پشتیبانی تلفنی و اعزام تکنسین در سراسر کشور</li>
                  <li><Check size={16} /> وضعیت گارانتی را از <Link to="/warranty" className="p-link">صفحه‌ی استعلام گارانتی</Link> ببینید</li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {related.data.length > 0 && (
        <section className="p-section p-section-alt">
          <div className="p-wrap">
            <div className="p-section-head"><div><span className="p-eyebrow">پیشنهاد ماردین</span><h2 className="p-title">محصولات مرتبط</h2></div><Link to="/products" className="p-link">همه‌ی محصولات</Link></div>
            <div className="p-grid p-grid-3">{related.data.map((p) => <div key={p.id} className="m-reveal"><ProductCard product={p} /></div>)}</div>
          </div>
        </section>
      )}
      <CtaBand />
    </>
  );
}
