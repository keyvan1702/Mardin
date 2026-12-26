import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, PackageSearch, ArrowLeft, Database, LayoutGrid } from "lucide-react";
import PageHero from "../../component/public/PageHero";
import CtaBand from "../../component/public/CtaBand";
import { ProductCard } from "../../component/public/Cards";
import { DEVICE_ART, deviceKeyFor } from "../../component/public/DeviceArt";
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

      <div className="p-wrap p-tabbar-wrap">
        <div className="p-tabbar" role="group" aria-label="دسته‌بندی محصولات">
          <button type="button" className="p-tab-pill" aria-pressed={category === "all"} onClick={() => setCategory("all")}><LayoutGrid size={28} strokeWidth={1.5} aria-hidden="true" /><span>همه محصولات</span></button>
          {cats.data.items.map((c) => (
            <button key={c.id} type="button" className="p-tab-pill" aria-pressed={category === c.slug} onClick={() => setCategory(category === c.slug ? "all" : c.slug)}>
              <span className="p-tab-art" aria-hidden="true">{DEVICE_ART[deviceKeyFor(c.name)]}</span><span>{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      <section className="p-section" style={{ paddingTop: 40 }}>
        <div className="p-wrap">
          <div className="p-toolbar p-toolbar-end">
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
