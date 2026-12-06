import { db } from "./store";
import { api, getSession, isPanelAdmin, specsToText, normalizeProduct, normalizeCategory } from "./apiService";
import { request } from "./http";
import { nowISO } from "../utils/format";
import { warrantyInfo, nextService } from "../utils/warranty";
import {
  CATEGORIES, PRODUCTS, POSTS, PORTFOLIO, JOBS, COURSES, FAQS,
} from "../data/siteContent";

/**
 * لایه‌ی داده‌ی سایت عمومی.
 *
 * وضعیت اتصال به API (طبق api.json):
 *  ✔ استان/شهر ........ GET /provinces (بدون توکن) ← services/geo.js
 *  ✔ ورود و ثبت‌نام ... /auth/otp/* و پروفایل ← services/apiService.js (api.auth / api.profile)
 *  ◐ محصولات و دسته‌ها .. فقط /admin/* (نیاز به توکن مدیر): وقتی مدیر وارد شده داده‌ی زنده‌ی API نشان داده می‌شود،
 *                          برای بازدیدکننده‌ی عادی نمونه‌ی ثابت تا زمانی که بک‌اند endpoint عمومی بسازد (VITE_PUBLIC_API=true)
 *  ✘ مقاله، نمونه‌کار، فرصت شغلی، دوره، پیام تماس، درخواست خدمات، استعلام گارانتی: endpoint ندارند
 *
 * هرجا endpoint نیست، همین‌جا یک جایگزین موقت (داده‌ی ثابت یا حافظه‌ی محلی پنل) است.
 * خروجی همه‌ی توابع async و هم‌شکل خروجی normalizeProduct / normalizeCategory است؛ پس بعد از آماده شدن
 * endpoint فقط بدنه‌ی این توابع عوض می‌شود و هیچ صفحه‌ای دست نمی‌خورد.
 */

const later = (v) => Promise.resolve(v);
const norm = (s = "") => String(s).replace(/[يى]/g, "ی").replace(/ك/g, "ک").toLowerCase();

/* ───────── منبع داده ─────────
 * ۱) نشست مدیر با دسترسی محصولات ← GET /admin/products و /admin/categories/tree (داده‌ی زنده‌ی API)
 * ۲) endpoint عمومی بدون توکن (وقتی بک‌اند ساخت): VITE_PUBLIC_API=true ← GET /products و /categories
 * ۳) داده‌ی نمونه‌ی data/siteContent.js
 * source در خروجی می‌گوید داده از کجا آمده: "api" | "sample"
 */
const PUBLIC_API = String(import.meta.env?.VITE_PUBLIC_API || "") === "true";
const canUseAdminApi = () => {
  const me = getSession();
  return !!me?.token && isPanelAdmin(me.roles);
};
const fromAdmin = (p) => {
  const plan = p.warrantyPlans.find((w) => w.plan?.type === "product")?.plan || p.warrantyPlans[0]?.plan;
  return {
    id: p.id, slug: p.slug || String(p.id), name: p.name, sub: p.categoryName, sku: p.sku, description: p.description,
    categoryId: p.categoryId, categorySlug: p.category?.slug || String(p.categoryId || ""), categoryName: p.categoryName,
    specs: typeof p.specs === "string" ? textToObject(specsToText(p.specs)) : (p.specs && !Array.isArray(p.specs) ? p.specs : {}),
    images: p.images.length ? p.images.map((i) => i.url) : (p.firstImage ? [p.firstImage] : []),
    firstImage: p.firstImage || p.images[0]?.url || "", features: [], price: p.price, stock: p.stock, unit: p.unit,
    warrantyMonths: plan?.durationMonths || 0, isActive: p.isActive,
  };
};
const textToObject = (txt) => Object.fromEntries(String(txt || "").split("\n").filter(Boolean).map((l, i) => { const k = l.indexOf(":"); return k > 0 ? [l.slice(0, k).trim(), l.slice(k + 1).trim()] : [`مورد ${i + 1}`, l]; }));
const adminCats = (tree) => tree.filter((c) => c.isActive).map((c) => ({ id: c.id, slug: c.slug, name: c.name, blurb: c.children?.length ? c.children.map((x) => x.name).slice(0, 3).join("، ") : "", image: "" }));

const toProduct = (p) => {
  const cat = CATEGORIES.find((c) => c.slug === p.categorySlug);
  return {
    id: p.id, slug: p.slug, name: p.name, sub: p.sub, sku: p.sku, description: p.description,
    categoryId: cat?.id ?? null, categorySlug: p.categorySlug, categoryName: cat?.name || "",
    specs: p.specs, images: p.images, firstImage: p.images[0], features: p.features || [], price: 0,
    warrantyMonths: p.warrantyMonths, isActive: true,
  };
};

export const catalog = {
  async categories() {
    if (PUBLIC_API) { try { const r = await request("GET", "/categories", { auth: false }); return { items: adminCats((r.data || []).map(normalizeCategory)), source: "api" }; } catch { /* نمونه */ } }
    if (canUseAdminApi()) { try { return { items: adminCats(await api.categories.tree()), source: "api" }; } catch { /* به نمونه برمی‌گردیم */ } }
    return { items: CATEGORIES, source: "sample" };
  },
  // params: { category (slug)، q، page، per_page }
  async products({ category = "", q = "", page = 1, per_page = 12 } = {}) {
    if (PUBLIC_API) {
      try {
        const r = await request("GET", "/products", { auth: false, params: { search: q.trim(), category: category === "all" ? "" : category, page, per_page } });
        const m = r.meta || {};
        return { items: (r.data || []).map((x) => fromAdmin(normalizeProduct(x))), source: "api", meta: { total: m.total ?? 0, page: m.current_page ?? page, perPage: m.per_page ?? per_page, lastPage: m.last_page ?? 1 } };
      } catch { /* نمونه */ }
    }
    if (canUseAdminApi()) {
      try {
        let category_id = "";
        if (category && category !== "all") category_id = (await catalog.categories()).items.find((c) => c.slug === category)?.id || "";
        const r = await api.products.list({ search: q.trim(), category_id, is_active: 1, page, per_page });
        return { items: r.items.map(fromAdmin), meta: r.meta, source: "api" };
      } catch { /* به نمونه برمی‌گردیم */ }
    }
    const query = norm(q.trim());
    const all = PRODUCTS.filter((p) => (!category || category === "all" || p.categorySlug === category) && (!query || norm(p.name).includes(query) || norm(p.sub).includes(query)));
    const start = (page - 1) * per_page;
    return {
      items: all.slice(start, start + per_page).map(toProduct), source: "sample",
      meta: { total: all.length, page, perPage: per_page, lastPage: Math.max(1, Math.ceil(all.length / per_page)) },
    };
  },
  // id عددی یا slug
  async product(key) {
    if (PUBLIC_API) { try { const r = await request("GET", `/products/${key}`, { auth: false }); return { ...fromAdmin(normalizeProduct(r.data)), source: "api" }; } catch { /* نمونه */ } }
    if (canUseAdminApi() && /^\d+$/.test(String(key))) { try { return { ...fromAdmin(await api.products.show(key)), source: "api" }; } catch { /* نمونه */ } }
    const p = PRODUCTS.find((x) => String(x.id) === String(key) || x.slug === key);
    if (!p) throw new Error("محصول پیدا نشد.");
    return { ...toProduct(p), source: "sample" };
  },
  async related(product, n = 3) {
    const { items } = await catalog.products({ category: product.categorySlug, per_page: 12 });
    const rest = items.filter((p) => p.id !== product.id);
    if (rest.length >= n) return rest.slice(0, n);
    const more = (await catalog.products({ per_page: 12 })).items.filter((p) => p.id !== product.id && !rest.some((r) => r.id === p.id));
    return [...rest, ...more].slice(0, n);
  },
};

/* ───────── محتوا ─────────
 * مقاله و خبر و ورکشاپ‌ها از همان داده‌ای می‌آیند که مدیر در پنل («محتوای وبسایت» و «ورکشاپ‌ها») ثبت می‌کند
 * (حافظه‌ی محلی پنل تا آماده شدن API)؛ بقیه از نمونه‌ی ثابت. */
const dayFa = (iso) => { try { return new Date(iso).toLocaleDateString("fa-IR", { year: "numeric", month: "2-digit", day: "2-digit" }); } catch { return ""; } };
const paragraphs = (t) => String(t || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
const adminPosts = () => {
  const map = (kind, label) => (db.all(kind) || []).filter((x) => x.status === "published").map((x) => ({
    id: `${kind}-${x.id}`, slug: `${kind === "articles" ? "a" : "n"}-${x.id}`, title: x.title, category: label, date: dayFa(x.date), sortKey: x.date,
    readMinutes: Math.max(2, Math.round(paragraphs(x.body).join(" ").length / 900) || 3), image: "", author: x.author || "تحریریه ماردین",
    excerpt: x.summary || paragraphs(x.body)[0] || x.title, body: paragraphs(x.body).length ? paragraphs(x.body) : [x.summary || x.title],
  }));
  return [...map("articles", "نگهداری و تعمیر"), ...map("news", "اخبار ماردین")];
};
const allPosts = () => [...adminPosts().sort((a, b) => String(b.sortKey).localeCompare(String(a.sortKey))), ...POSTS];

const adminCourses = () => (db.all("workshops") || []).filter((w) => w.status !== "done").map((w) => ({
  id: `w-${w.id}`, title: w.title, level: w.status === "full" ? "تکمیل ظرفیت" : "ثبت‌نام باز", duration: dayFa(w.date), capacity: w.capacity, enrolled: w.enrolled,
  price: w.location || "", image: "", topics: [`مدرس: ${w.instructor}`, `محل برگزاری: ${w.location}`, `ظرفیت باقی‌مانده: ${Math.max(0, w.capacity - w.enrolled).toLocaleString("fa-IR")} نفر`], full: w.status === "full", live: true,
}));

export const content = {
  posts: ({ category = "", q = "" } = {}) => {
    const query = norm(q.trim());
    return later(allPosts().filter((p) => (!category || category === "all" || p.category === category) && (!query || norm(p.title).includes(query) || norm(p.excerpt).includes(query))));
  },
  post: (slug) => {
    const p = allPosts().find((x) => x.slug === slug || String(x.id) === String(slug));
    return p ? later(p) : Promise.reject(new Error("مقاله پیدا نشد."));
  },
  portfolio: () => later(PORTFOLIO),
  jobs: () => later(JOBS),
  courses: () => later([...adminCourses(), ...COURSES]),
  faqs: () => later(FAQS),
};

/* ───────── پیام‌ها و درخواست‌ها (جایگزین موقت: حافظه‌ی محلی پنل) ───────── */
// kind: contact | service | quote | newsletter
export function submitInquiry(kind, data) {
  const labels = { contact: "پیام تماس", service: "درخواست خدمات", quote: "استعلام قیمت" };
  const name = String(data.name || "").trim();
  const phone = String(data.phone || "").trim();
  if (!name) throw new Error("نام و نام خانوادگی را وارد کنید.");
  if (!/^09\d{9}$/.test(phone)) throw new Error("شماره موبایل را درست وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).");
  const ref = `${kind === "contact" ? "MSG" : kind === "quote" ? "QT" : "RQ"}-${String(Date.now()).slice(-6)}`;
  const row = db.insert("inquiries", { ...data, name, phone, kind, ref, status: "new", createdAt: nowISO() });
  db.insert("inbox", { title: labels[kind] || "پیام جدید", text: `${name} • ${phone}`, at: nowISO(), unread: true, to: "/dashboard" });
  return { ...row, ref };
}

/* ───────── استعلام گارانتی با کد QR (جایگزین موقت: داده‌ی QR پنل) ───────── */
const maskName = (n = "") => { const [first = "", ...rest] = n.trim().split(/\s+/); return rest.length ? `${first} ${rest.map((r) => `${r[0]}.`).join(" ")}` : first; };
export function lookupWarranty(code) {
  const c = String(code || "").trim().toUpperCase();
  if (!c) throw new Error("کد محصول را وارد کنید.");
  const q = db.all("qr").find((x) => x.code.toUpperCase() === c);
  if (!q) throw new Error("محصولی با این کد پیدا نشد؛ کد روی برچسب محصول را دوباره بررسی کنید.");
  const w = warrantyInfo(q.installedAt, q.warrantyMonths);
  return {
    code: q.code, product: q.product, category: q.category, installedAt: q.installedAt, customer: maskName(q.customer),
    warrantyMonths: q.warrantyMonths, serviceEvery: q.serviceEvery, active: q.active,
    end: w.end, daysLeft: w.days, status: w.status, nextService: nextService(q.installedAt, q.serviceEvery),
    repairs: (q.repairs || []).length,
  };
}
