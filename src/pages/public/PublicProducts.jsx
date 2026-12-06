import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, PackageSearch, ArrowLeft, Database } from "lucide-react";
import PageHero from "../../component/public/PageHero";
import CtaBand from "../../component/public/CtaBand";
import { ProductCard } from "../../component/public/Cards";
import { Media } from "../../component/public/Img";
import usePublicData from "../../hooks/usePublicData";
import useDebounced from "../../hooks/useDebounced";
import useReveal from "../../hooks/useReveal";
import { catalog } from "../../services/publicApi";
import { PHOTOS } from "../../data/siteContent";

const PER_PAGE = 9;

export default function PublicProducts() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "all";
  const [q, setQ] = useState("");
  const search = useDebounced(q);
  const [page, setPage] = useState(1);

  const cats = usePublicData(() => catalog.categories(), [], { items: [] });
  const list = usePublicData(() => catalog.products({ category, q: search, page, per_page: PER_PAGE }), [category, search, page], { items: [], meta: {} });
  useReveal([list.data, cats.data]);
  useEffect(() => { setPage(1); }, [category, search]);

  const setCategory = (slug) => setParams(slug === "all" ? {} : { category: slug });
  const { items, meta = {}, source } = list.data;
  const active = cats.data.items.find((c) => c.slug === category);

  return (
    <>
      <PageHero
        crumbs={[{ label: "محصولات" }]}
        title="محصولات"
        accent="ماردین"
        subtitle="کرکره برقی، درب جکی و ریلی، سایبان و قطعات یدکی؛ همه با گارانتی معتبر و نصب تخصصی."
        image={PHOTOS.industrial}
        meta={<><span>{cats.data.items.length.toLocaleString("fa-IR")} دسته‌بندی</span><span>گارانتی ۱۲ تا ۲۴ ماهه</span><span>نصب در سراسر کشور</span></>}
      />

      <section className="p-section" style={{ paddingTop: 48 }}>
        <div className="p-wrap">
          {cats.data.items.length > 0 && (
            <div className="p-grid p-grid-4 p-cats" style={{ marginBottom: 48 }}>
              {cats.data.items.map((c) => (
                <button key={c.id} type="button" onClick={() => setCategory(category === c.slug ? "all" : c.slug)} aria-pressed={category === c.slug} className={`p-card p-card-hover p-cat ${category === c.slug ? "is-on" : ""}`}>
                  <div className="p-media"><Media src={c.image} alt="" /></div>
                  <div className="p-cat-body"><b>{c.name}</b><span>{c.blurb}</span></div>
                </button>
              ))}
            </div>
          )}

          <div className="p-toolbar">
            <div className="p-chips" role="group" aria-label="فیلتر دسته‌بندی">
              <button type="button" className="p-chip" aria-pressed={category === "all"} onClick={() => setCategory("all")}>همه محصولات</button>
              {cats.data.items.map((c) => <button key={c.id} type="button" className="p-chip" aria-pressed={category === c.slug} onClick={() => setCategory(c.slug)}>{c.name}</button>)}
            </div>
            <label className="p-search">
              <Search size={18} aria-hidden="true" />
              <input type="search" placeholder="جستجوی محصول..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="جستجوی محصول" />
            </label>
          </div>

          {source === "api" && <div className="p-alert p-alert-ok" style={{ marginBottom: 24 }}><Database size={18} /> نمایش داده‌ی زنده‌ی محصولات از API (به‌عنوان مدیر وارد شده‌اید).</div>}
          {active?.blurb && <p className="p-sub" style={{ marginBottom: 24, marginTop: -8 }}>{active.name}: {active.blurb}</p>}
          {list.error && <div className="p-alert p-alert-error" role="alert">{list.error}</div>}

          {!list.loading && items.length === 0 ? (
            <div className="p-empty"><PackageSearch size={40} /><p>محصولی با این مشخصات پیدا نشد.</p></div>
          ) : (
            <div className="p-grid p-grid-3">{items.map((p) => <div key={p.id} className="m-reveal"><ProductCard product={p} /></div>)}</div>
          )}

          {meta.lastPage > 1 && (
            <nav className="p-pager" aria-label="صفحه‌بندی">
              {Array.from({ length: meta.lastPage }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" className="p-chip" aria-pressed={n === page} onClick={() => setPage(n)}>{n.toLocaleString("fa-IR")}</button>
              ))}
            </nav>
          )}

          <div className="p-alert p-alert-info" style={{ marginTop: 40 }}>
            <span>قیمت دقیق هر محصول بعد از بازدید و اندازه‌گیری اعلام می‌شود. برای برآورد اولیه از <Link to="/calculator" className="p-link">ماشین‌حساب قیمت <ArrowLeft size={14} /></Link> استفاده کنید.</span>
          </div>
        </div>
      </section>
      <CtaBand title="برای انتخاب محصول مناسب" accent="مشاوره‌ی رایگان" text="نیاز خود را بگویید؛ کارشناس ما بهترین مدل را از نظر قیمت و کارایی پیشنهاد می‌دهد." />
    </>
  );
}
