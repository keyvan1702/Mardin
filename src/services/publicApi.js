import { db } from "./store";
import { specsToText } from "./apiService";
import { request } from "./http";
import { nowISO } from "../utils/format";
import { warrantyInfo, nextService } from "../utils/warranty";
import {
  CATEGORIES, PRODUCTS, POSTS, PORTFOLIO, JOBS, COURSES, FAQS, DEFAULT_LOCATION,
} from "../data/siteContent";

/**
 * لایه‌ی داده‌ی سایت عمومی.
 *
 * وضعیت اتصال به API (طبق api.json):
 *  ✔ ورود و ثبت‌نام ... /auth/otp/* و پروفایل ← services/apiService.js (api.auth / api.profile)
 *  ✔ محصولات و دسته‌ها .. /catalog/* (عمومی)؛ فقط اگر سرور پاسخ ندهد نمونه‌ی ثابت
 *  ✘ مقاله، نمونه‌کار، فرصت شغلی، دوره، پیام تماس، درخواست خدمات، استعلام گارانتی: endpoint ندارند
 *
 * هرجا endpoint نیست، همین‌جا یک جایگزین موقت (داده‌ی ثابت یا حافظه‌ی محلی پنل) است.
 */

const later = (v) => Promise.resolve(v);
const norm = (s = "") => String(s).replace(/[يى]/g, "ی").replace(/ك/g, "ک").toLowerCase();

const fromCatalog = (p) => {
  const images = (p.images || []).map((i) => i.original_url);
  if (!images.length && p.thumbnail) images.push(p.thumbnail);
  return {
    id: p.id, slug: p.slug, name: p.name, sub: p.category?.name || "", sku: "", description: p.description || "",
    categoryId: p.category?.id ?? null, categorySlug: p.category?.slug || "", categoryName: p.category?.name || "",
    specs: textToObject(specsToText(p.specs)), images, firstImage: p.thumbnail || images[0] || "", features: [], price: 0,
    unit: p.unit, inStock: p.in_stock, warrantyMonths: p.warranty_plans?.[0]?.duration_months || 0, isActive: true,
  };
};
const flat = (tree) => tree.flatMap((c) => [c, ...flat(c.children || [])]);
const catalogTree = () => request("GET", "/catalog/categories", { auth: false }).then((r) => r.data || []);
const textToObject = (txt) => Object.fromEntries(String(txt || "").split("\n").filter(Boolean).map((l, i) => { const k = l.indexOf(":"); return k > 0 ? [l.slice(0, k).trim(), l.slice(k + 1).trim()] : [`مورد ${i + 1}`, l]; }));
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
    try {
      const items = (await catalogTree()).map((c) => ({ id: c.id, slug: c.slug, name: c.name, blurb: (c.children || []).map((x) => x.name).slice(0, 3).join("، "), image: "" }));
      return { items, source: "api" };
    } catch {
      return { items: CATEGORIES, source: "sample" };
    }
  },
  async products({ category = "", q = "", page = 1, per_page = 12 } = {}) {
    try {
      let category_id = "";
      if (category && category !== "all") category_id = flat(await catalogTree()).find((c) => c.slug === category)?.id || "";
      const r = await request("GET", "/catalog/products", { auth: false, params: { search: q.trim(), category_id, page, per_page } });
      const m = r.meta || {};
      return { items: (r.data || []).map(fromCatalog), source: "api", meta: { total: m.total ?? 0, page: m.current_page ?? page, perPage: m.per_page ?? per_page, lastPage: m.last_page ?? 1 } };
    } catch { /* سرور در دسترس نیست: نمونه */ }
    const query = norm(q.trim());
    const all = PRODUCTS.filter((p) => (!category || category === "all" || p.categorySlug === category) && (!query || norm(p.name).includes(query) || norm(p.sub).includes(query)));
    const start = (page - 1) * per_page;
    return {
      items: all.slice(start, start + per_page).map(toProduct), source: "sample",
      meta: { total: all.length, page, perPage: per_page, lastPage: Math.max(1, Math.ceil(all.length / per_page)) },
    };
  },
  async product(key) {
    try { return { ...fromCatalog((await request("GET", `/catalog/products/${key}`, { auth: false })).data), source: "api" }; } catch { /* نمونه */ }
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
// kind: contact | service | quote | callback | newsletter
export function submitInquiry(kind, data) {
  const labels = { contact: "پیام تماس", service: "درخواست خدمات", quote: "استعلام قیمت", callback: "درخواست تماس" };
  const name = String(data.name || "").trim() || (kind === "callback" ? "درخواست تماس" : "");
  const phone = String(data.phone || "").trim();
  if (!name) throw new Error("نام و نام خانوادگی را وارد کنید.");
  if (!/^09\d{9}$/.test(phone)) throw new Error("شماره موبایل را درست وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).");
  const ref = `${kind === "contact" ? "MSG" : kind === "quote" ? "QT" : kind === "callback" ? "CB" : "RQ"}-${String(Date.now()).slice(-6)}`;
  const row = db.insert("inquiries", {
    ...data, name, phone, kind, ref, status: "new", createdAt: nowISO(),
    // موقعیت ثابت پلتفرم (فعلاً یک شهر)
    province_id: data.province_id ?? DEFAULT_LOCATION.province_id,
    city_id: data.city_id ?? DEFAULT_LOCATION.city_id,
    province: data.province ?? DEFAULT_LOCATION.province,
    city: data.city ?? DEFAULT_LOCATION.city,
  });
  db.insert("inbox", { title: labels[kind] || "پیام جدید", text: `${name} • ${phone}`, at: nowISO(), unread: true, to: "/dashboard" });
  return { ...row, ref };
}

// stage = تعداد مرحله‌های انجام‌شده (۱ = «ثبت» انجام شده و منتظر تماس کارشناس)
const STAGES = { new: 1, contacted: 2, scheduled: 3, done: 4 };
export function lookupInquiry(ref, phone) {
  const r = String(ref || "").trim().toUpperCase();
  const p = String(phone || "").trim();
  if (!r) throw new Error("کد پیگیری را وارد کنید.");
  if (!/^09\d{9}$/.test(p)) throw new Error("شماره موبایلی که با آن درخواست داده‌اید را درست وارد کنید.");
  const row = (db.all("inquiries") || []).find((x) => String(x.ref).toUpperCase() === r && x.phone === p);
  if (!row) throw new Error("درخواستی با این کد و شماره پیدا نشد. کد را دوباره بررسی کنید یا با پشتیبانی تماس بگیرید.");
  return {
    ref: row.ref, kind: row.kind, service: row.service || (row.kind === "callback" ? "درخواست تماس" : "درخواست خدمات"),
    createdAt: row.createdAt, urgent: row.priority === "urgent",
    stage: row.kind === "callback" ? Math.min(STAGES[row.status] ?? 1, 2) : (STAGES[row.status] ?? 1),
  };
}

/* ───────── درخواست‌های من (پنل کاربر) ───────── */
const STAGE_LABEL = { 1: "در انتظار تماس کارشناس", 2: "کارشناس تماس گرفت", 3: "زمان بازدید هماهنگ شد", 4: "انجام شد" };
export function myInquiries(userId) {
  if (!userId) return [];
  return (db.all("inquiries") || [])
    .filter((x) => x.userId === userId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map((row) => {
      const stage = row.kind === "callback" ? Math.min(STAGES[row.status] ?? 1, 2) : (STAGES[row.status] ?? 1);
      return {
        ref: row.ref,
        kind: row.kind,
        service: row.service || (row.kind === "callback" ? "درخواست تماس" : row.kind === "quote" ? "استعلام قیمت" : row.kind === "contact" ? "پیام تماس" : "درخواست خدمات"),
        createdAt: row.createdAt,
        urgent: row.priority === "urgent",
        status: row.status || "new",
        stage,
        stageLabel: STAGE_LABEL[stage] || STAGE_LABEL[1],
        phone: row.phone,
      };
    });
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