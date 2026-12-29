import { request, requestBlob, setTokenGetter, setUnauthorizedHandler, ApiError } from "./http";
import { getState } from "./store";
import { requestSeries } from "./stats";

/**
 * لایه‌ی سرویس: ارتباط با Mardin API (ورود با OTP، پروفایل، کاربران، مشتریان، نیروی کار،
 * دسته‌بندی‌ها، محصولات و پلن‌های گارانتی).
 * فاکتور، QR، پرونده نصب و گارانتی هم به API وصل‌اند؛ درخواست‌های خدمات، ورکشاپ‌ها و اعلان‌ها
 * هنوز endpoint ندارند و از services/store.js می‌آیند.
 */
export { ApiError };
export const AUTH_KEY = "mardin_auth";

/* ───────── نشست (توکن + اطلاعات کاربر) ───────── */
export function getSession() {
  try {
    const raw = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// remember روشن = localStorage، خاموش = sessionStorage
export function saveSession({ user, token }, remember = true) {
  clearSession();
  const store = remember ? localStorage : sessionStorage;
  store.setItem(AUTH_KEY, JSON.stringify({ ...user, token }));
  window.dispatchEvent(new Event("mardin:session"));
}

export function clearSession() {
  localStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(AUTH_KEY);
  window.dispatchEvent(new Event("mardin:session"));
}

setTokenGetter(() => getSession()?.token || null);
// توکن منقضی یا باطل‌شده: خروج و بازگشت به صفحه‌ی ورود
setUnauthorizedHandler(() => {
  // مدیران به /login پنل می‌روند و کاربران به /join سایت عمومی
  const toPanel = isPanelAdmin(getSession()?.roles);
  clearSession();
  const target = toPanel ? "/login" : "/join";
  if (!window.location.pathname.startsWith(target)) window.location.assign(target);
});

/* ───────── نقش‌ها ───────── */
// بالاترین نقش یک کاربر (برای نمایش و نگاشت به سطح دسترسی پنل)
const RANK = ["super-admin", "admin", "operator", "accountant", "technician", "customer", "learner"];
export const primaryRole = (roles = []) => RANK.find((r) => roles.includes(r)) || roles[0] || "customer";
// نقش‌هایی که وارد پنل می‌شوند (کارکنان)؛ نصاب، مشتری و هنرجو نه
export const PANEL_ROLES = ["super-admin", "admin", "operator", "accountant"];
export const isPanelAdmin = (roles = []) => roles.some((r) => PANEL_ROLES.includes(r));

/* ───────── تبدیل پاسخ API به شکل داخلی ───────── */
const names = (list) => (Array.isArray(list) ? list : []).map((x) => (typeof x === "string" ? x : x?.name)).filter(Boolean);

export function normalizeUser(raw = {}) {
  const roles = names(raw.roles);
  return {
    id: raw.id,
    name: raw.name || "",
    email: raw.email || "",
    phone: raw.phone || "",
    status: raw.status || "active", // active | suspended
    roles,
    permissions: names(raw.permissions),
    emailVerified: !!raw.email_verified,
    phoneVerified: !!raw.phone_verified,
    tokensCount: raw.tokens_count ?? 0,
    lastLoginAt: raw.last_login_at || null,
    lastLoginIp: raw.last_login_ip || null,
    createdAt: raw.created_at || null,
    deletedAt: raw.deleted_at || null,
  };
}

// اطلاعات صفحه‌بندی (ساختار دقیق به API بستگی دارد؛ چند حالت رایج پشتیبانی می‌شود)
function pageMeta(json, perPage) {
  const m = json?.meta || json?.pagination || json?.data?.meta || {};
  return {
    total: m.total ?? json?.total ?? null,
    page: m.current_page ?? m.page ?? 1,
    lastPage: m.last_page ?? m.lastPage ?? 1,
    perPage: m.per_page ?? perPage ?? 20,
  };
}

const list = (json, perPage) => ({
  items: (Array.isArray(json.data) ? json.data : json.data?.data || []).map(normalizeUser),
  meta: pageMeta(json, perPage),
});

// نام استان/شهر: اگر API آبجکت یا نام فرستاد همان، وگرنه فقط شناسه نگه داشته می‌شود
const placeName = (raw, key) => raw?.[key]?.name ?? raw?.[`${key}_name`] ?? (typeof raw?.[key] === "string" ? raw[key] : "");

// پروفایل مشتری (CustomerProfileResource): id پروفایل است، user.id شناسه‌ی حساب
export function normalizeCustomer(raw = {}) {
  const user = normalizeUser(raw.user || {});
  return {
    id: raw.id,
    user,
    userId: user.id,
    provinceId: raw.province_id ?? raw.province?.id ?? null,
    cityId: raw.city_id ?? raw.city?.id ?? null,
    province: placeName(raw, "province"),
    city: placeName(raw, "city"),
    address: raw.address || "",
    createdAt: raw.created_at || null,
    updatedAt: raw.updated_at || null,
  };
}

// پروفایل نیروی کار (WorkforceProfileResource): درخواست نصاب/هنرجو با وضعیت تأیید
export function normalizeWorkforce(raw = {}) {
  const user = normalizeUser(raw.user || {});
  return {
    id: raw.id, // شناسه‌ی workforce (نه user.id)
    user,
    userId: user.id,
    requestedRole: raw.requested_role || "",
    approvalStatus: raw.approval_status || "pending", // pending | approved | rejected
    reviewedAt: raw.reviewed_at || null,
    rejectionReason: raw.rejection_reason || "",
    birthDate: raw.birth_date || "",
    hasDrivingLicense: raw.has_driving_license == null ? null : !!raw.has_driving_license,
    address: raw.address || "",
    provinceId: raw.province_id ?? raw.province?.id ?? null,
    cityId: raw.city_id ?? raw.city?.id ?? null,
    province: placeName(raw, "province"),
    city: placeName(raw, "city"),
    // پاسخ workforce تاریخ ثبت ندارد؛ تاریخ ساخت حساب کاربر جایگزین می‌شود
    createdAt: raw.created_at || raw.user?.created_at || null,
    updatedAt: raw.updated_at || null,
  };
}

const listWith = (mapper) => (json, perPage) => ({
  items: (Array.isArray(json.data) ? json.data : json.data?.data || []).map(mapper),
  meta: pageMeta(json, perPage),
});

// ساخت FormData: مقدار خالی/undefined ارسال نمی‌شود؛ boolean به 1/0؛ فایل همان‌طور که هست
function toFormData(data = {}) {
  const fd = new FormData();
  Object.entries(data).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "") return;
    if (typeof v === "boolean") fd.append(k, v ? "1" : "0");
    else fd.append(k, v);
  });
  return fd;
}

// دانلود فایل خصوصی و ذخیره در سیستم کاربر
export async function saveBlobAs(path, fallbackName) {
  const { blob, filename } = await requestBlob(path, { fallbackName });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ساختار پاسخ لاگ‌ها و دستگاه‌ها
const rows = (json) => (Array.isArray(json.data) ? json.data : json.data?.data || []);

/* ───────── نیروی کار (workforce): /admin/technicians و /admin/learners ───────── */
// درخواست همکاری با وضعیت تأیید؛ ساخت و ویرایش multipart است. id همه‌جا شناسه‌ی workforce است (نه user.id)
function workforceApi(kind) {
  const base = `/admin/${kind}`;
  return {
    // params: { approval_status, q, province_id, city_id, has_driving_license, created_from, created_to, sort, direction, page, per_page }
    list: (params) => request("GET", base, { params }).then((r) => listWith(normalizeWorkforce)(r, params?.per_page)),
    show: (id) => request("GET", `${base}/${id}`).then((r) => normalizeWorkforce(r.data)),
    // cv (تا ۱۰ مگابایت) و photo (تا ۵ مگابایت، نسبت ۳:۴) اجباری‌اند
    create: (data) => request("POST", base, { body: toFormData(data) }).then((r) => normalizeWorkforce(r.data)),
    // ویرایش: PATCH + multipart؛ لاراول فایل را روی PATCH نمی‌خواند، پس با _method از POST می‌فرستیم
    update(id, data) {
      const fd = toFormData(data);
      fd.append("_method", "PATCH");
      return request("POST", `${base}/${id}`, { body: fd }).then((r) => normalizeWorkforce(r.data));
    },
    approve: (id) => request("POST", `${base}/${id}/approve`).then((r) => normalizeWorkforce(r.data)),
    reject: (id, reason) => request("POST", `${base}/${id}/reject`, { body: { reason } }).then((r) => normalizeWorkforce(r.data)),
    // fileKind: cv | photo
    file: (id, fileKind) => requestBlob(`${base}/${id}/files/${fileKind}`, { fallbackName: fileKind === "cv" ? "cv.pdf" : "photo.jpg" }),
    download: (id, fileKind) => saveBlobAs(`${base}/${id}/files/${fileKind}`, fileKind === "cv" ? "cv.pdf" : "photo.jpg"),
    // فقط تعداد برای داشبورد
    async total(approval_status) {
      const { meta, items } = await this.list({ approval_status, per_page: 1 });
      return meta.total ?? items.length;
    },
  };
}

// توکن و کاربر از پاسخ ورود
function sessionFrom(d) {
  const token = d.token ?? d.access_token ?? d.plain_text_token ?? d.api_token;
  if (!token) throw new ApiError("پاسخ ورود توکن نداشت؛ ساختار پاسخ API را بررسی کنید.");
  return { token, user: normalizeUser(d.user ?? d) };
}

/* ───────── دسته‌بندی، پلن گارانتی و محصول ───────── */
export const PRODUCT_UNITS = { piece: "عدد", square_meter: "متر مربع", meter: "متر" };
export const WARRANTY_TYPES = { product: "گارانتی محصول", installation: "سرویس دوره‌ای" }; // نوع installation در API همان پلن سرویس دوره‌ای است
export const PRICE_TYPES = { fixed: "مبلغ ثابت (تومان)", percent: "درصد قیمت محصول" };

export function normalizeCategory(raw = {}) {
  return {
    id: raw.id,
    parentId: raw.parent_id ?? null,
    name: raw.name || "",
    slug: raw.slug || "",
    sortOrder: raw.sort_order ?? 0,
    isActive: raw.is_active !== false,
    children: (raw.children || []).map(normalizeCategory),
    createdAt: raw.created_at || null,
    updatedAt: raw.updated_at || null,
  };
}

export function normalizeWarrantyPlan(raw = {}) {
  return {
    id: raw.id,
    type: raw.type || "product", // product | installation
    name: raw.name || "",
    durationMonths: raw.duration_months ?? 0,
    checkupIntervalMonths: raw.checkup_interval_months ?? null,
    terms: raw.terms || "",
    exclusions: raw.exclusions || "",
    isActive: raw.is_active !== false,
    createdAt: raw.created_at || null,
    updatedAt: raw.updated_at || null,
  };
}

export function normalizeProductImage(raw = {}) {
  return { id: raw.id, url: raw.original_url || "", thumb: raw.thumb_url || raw.original_url || "", order: raw.order_column ?? 0 };
}

// مشخصات فنی: API شیء {کلید: مقدار} می‌گیرد؛ در پاسخ ممکن است متن یا شیء باشد
export function specsToText(specs) {
  if (!specs) return "";
  if (typeof specs === "string") {
    try { return specsToText(JSON.parse(specs)); } catch { return specs; }
  }
  if (Array.isArray(specs)) return specs.join("\n");
  return Object.entries(specs).map(([k, v]) => `${k}: ${v}`).join("\n");
}
// هر خط «کلید: مقدار» → { کلید: مقدار } (حداکثر ۳۰ مورد)؛ خالی = null
export function textToSpecs(text) {
  const out = {};
  String(text || "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 30).forEach((line, i) => {
    const at = line.indexOf(":");
    if (at > 0) out[line.slice(0, at).trim()] = line.slice(at + 1).trim();
    else out[`مورد ${i + 1}`] = line;
  });
  return Object.keys(out).length ? out : null;
}

export function normalizeProduct(raw = {}) {
  return {
    id: raw.id,
    categoryId: raw.category_id ?? raw.category?.id ?? null,
    category: raw.category ? normalizeCategory(raw.category) : null,
    categoryName: raw.category?.name || "",
    name: raw.name || "",
    slug: raw.slug || "",
    sku: raw.sku || "",
    description: raw.description || "",
    specs: raw.specs ?? null,
    price: raw.price ?? 0,
    stock: raw.stock_quantity ?? 0,
    unit: raw.unit || "piece",
    isActive: raw.is_active !== false,
    firstImage: raw.first_image || null,
    images: (raw.images || []).map(normalizeProductImage),
    warrantyPlans: (raw.warranty_plans || []).map((w) => ({
      planId: w.warranty_plan_id,
      plan: w.warranty_plan ? normalizeWarrantyPlan(w.warranty_plan) : null,
      priceType: w.price_type || "fixed",
      priceValue: w.price_value ?? 0,
    })),
    createdAt: raw.created_at || null,
    updatedAt: raw.updated_at || null,
  };
}

const get = (path, params) => request("GET", path, { params }).then((r) => r.data);
const post = (path, body) => request("POST", path, { body }).then((r) => r.data);
const paged = (path, params) => request("GET", path, { params }).then((r) => ({ items: rows(r), meta: pageMeta(r, params?.per_page) }));

// خبر دادن به کش‌ها وقتی پلن‌های یک محصول عوض می‌شود
const planListeners = new Set();
export const onProductPlansChange = (fn) => planListeners.add(fn);

/* ───────── API ───────── */
export const api = {
  /* ورود با کد پیامکی (OTP) */
  auth: {
    // → { expires_in, resend_after } (ثانیه)
    sendOtp: (phone) => request("POST", "/auth/otp/send", { auth: false, body: { phone } }).then((r) => r.data || {}),

    // موبایل ثبت‌نام‌نشده: requiresRegistration؛ وگرنه { token, user }
    async verifyOtp({ phone, code, remember, device_name }) {
      const r = await request("POST", "/auth/otp/verify", { auth: false, body: { phone, code, remember, device_name } });
      const d = r.data || {};
      // موبایل ثبت‌نام‌نشده: registration_token یک‌بارمصرف برای ادامه‌ی ثبت‌نام (۶۴ نویسه)
      if (d.requires_registration) return { requiresRegistration: true, registrationToken: d.registration_token || "", registrationExpiresIn: d.registration_expires_in || 0 };
      return sessionFrom(d);
    },

    // ثبت‌نام مشتری بعد از تأیید کد: name، address، province_id، city_id و registration_token اجباری‌اند
    registerCustomer: (data) =>
      request("POST", "/auth/otp/register/customer", { auth: false, body: data }).then((r) => ({ ...sessionFrom(r.data || {}), profile: r.data?.profile ? normalizeCustomer(r.data.profile) : null })),

    // ثبت‌نام هنرجو/نصاب با درخواست همکاری در انتظار تأیید (multipart): + birth_date، cv (تا ۱۰MB)، photo (تا ۵MB)
    registerWorkforce: (kind, data) =>
      request("POST", `/auth/otp/register/${kind}`, { auth: false, body: toFormData(data) }).then((r) => sessionFrom(r.data || {})),

    me: () => request("GET", "/auth/me").then((r) => normalizeUser(r.data)),
    // فقط توکن همین نشست باطل می‌شود
    logout: () => request("POST", "/auth/logout"),
    // همه‌ی نشست‌ها (همه‌ی دستگاه‌ها)
    logoutAll: () => request("POST", "/auth/logout-all"),

    // ─── فعلاً در UI پنل استفاده نمی‌شود (برای بعد): ورود با ایمیل/رمز، بازیابی رمز با پیامک ───
    // ورود با ایمیل و رمز عبور (remember: توکن ۳۰ روزه به‌جای ۱ روزه)
    login: ({ email, password, remember, device_name }) =>
      request("POST", "/auth/login", { auth: false, body: { email, password, remember, device_name } }).then((r) => sessionFrom(r.data || {})),

    // بازیابی رمز با پیامک: کد ← reset_token ← رمز جدید (همه‌ی نشست‌ها بسته می‌شوند)
    forgotPasswordPhone: (phone) => request("POST", "/auth/password/forgot-phone", { auth: false, body: { phone } }).then((r) => r.data || {}),
    verifyPhoneReset: ({ phone, code }) => request("POST", "/auth/password/verify-phone", { auth: false, body: { phone, code } }).then((r) => r.data || {}),
    resetPasswordPhone: ({ reset_token, password, password_confirmation }) =>
      request("POST", "/auth/password/reset-phone", { auth: false, body: { reset_token, password, password_confirmation } }),
  },

  /* پروفایل من */
  profile: {
    get: () => request("GET", "/profile").then((r) => normalizeUser(r.data)),
    update: (name) => request("PUT", "/profile", { body: { name } }).then((r) => normalizeUser(r.data)),
    // حذف حساب: با کد پیامکی شماره‌ی فعلی
    destroy: (current_phone_code) => request("DELETE", "/profile", { params: { current_phone_code } }),
    devices: () => request("GET", "/profile/devices").then(rows),
    revokeDevice: (id) => request("DELETE", `/profile/devices/${id}`),
    loginHistory: (params) => request("GET", "/profile/login-history", { params }).then((r) => ({ items: rows(r), meta: pageMeta(r, params?.per_page) })),
    // پروفایل مشتری (موقعیت و آدرس): فقط برای حساب‌های مشتری
    customer: {
      get: () => request("GET", "/profile/customer").then((r) => normalizeCustomer(r.data)),
      // address، province_id، city_id اجباری‌اند
      save: (data) => request("PUT", "/profile/customer", { body: data }).then((r) => normalizeCustomer(r.data)),
    },
    // درخواست همکاری من (هنرجو یا نصاب)
    workforce: {
      get: () => request("GET", "/profile/workforce").then((r) => (r.data ? normalizeWorkforce(r.data) : null)),
      // requested_role: learner | technician ؛ birth_date، address، province_id، city_id اجباری؛ cv و photo اختیاری‌اند
      apply: (data) => request("POST", "/profile/workforce/applications", { body: toFormData(data) }).then((r) => normalizeWorkforce(r.data)),
      // ویرایش با PATCH؛ فایل روی PATCH خوانده نمی‌شود، پس با _method از POST
      update(data) {
        const fd = toFormData(data);
        fd.append("_method", "PATCH");
        return request("POST", "/profile/workforce", { body: fd }).then((r) => normalizeWorkforce(r.data));
      },
      download: (fileKind) => saveBlobAs(`/profile/workforce/files/${fileKind}`, fileKind === "cv" ? "cv.pdf" : "photo.jpg"),
    },
    // تغییر شماره: کد به شماره‌ی فعلی ← کد به شماره‌ی جدید
    // ─── فعلاً در UI استفاده نمی‌شود (برای بعد): تغییر رمز و ایمیل ───
    // current_password فقط وقتی لازم است که حساب از قبل رمز داشته باشد؛ keep_current: همین نشست باز بماند و بقیه بسته شوند
    changePassword: ({ current_password, password, password_confirmation, keep_current }) =>
      request("PUT", "/auth/password", { body: { current_password: current_password || null, password, password_confirmation, keep_current } }),
    // ایمیل جدید بعد از باز کردن لینک تأیید اعمال می‌شود؛ current_phone_code از sendCurrentPhoneCode
    changeEmail: ({ email, password, current_phone_code }) =>
      request("POST", "/auth/email/change", { body: { email, password: password || null, current_phone_code } }),
    resendEmailVerification: () => request("POST", "/auth/email/resend"),
    sendCurrentPhoneCode: () => request("POST", "/auth/reauth/phone-code").then((r) => r.data || {}),
    // طبق API: یکی از current_phone_code یا password کافی است
    sendPhoneChange: ({ phone, current_phone_code, password }) => request("POST", "/auth/phone/send", { body: { phone, ...(current_phone_code ? { current_phone_code } : {}), ...(password ? { password } : {}) } }).then((r) => r.data || {}),
    verifyPhoneChange: ({ phone, code }) => request("POST", "/auth/phone/verify", { body: { phone, code } }).then((r) => normalizeUser(r.data)),
  },

  /* مدیریت کاربران (ادمین) */
  users: {
    list: (params) => request("GET", "/admin/users", { params }).then((r) => list(r, params?.per_page)),
    show: (id) => request("GET", `/admin/users/${id}`).then((r) => normalizeUser(r.data)),
    // phone یا email یکی کافی است؛ mark_verified شماره را تأییدشده ثبت می‌کند
    create: (data) => request("POST", "/admin/users", { body: { mark_verified: true, ...data } }).then((r) => normalizeUser(r.data)),
    update: (id, data) => request("PUT", `/admin/users/${id}`, { body: data }).then((r) => normalizeUser(r.data)),
    destroy: (id) => request("DELETE", `/admin/users/${id}`),
    suspend: (id) => request("POST", `/admin/users/${id}/suspend`).then((r) => normalizeUser(r.data)),
    activate: (id) => request("POST", `/admin/users/${id}/activate`).then((r) => normalizeUser(r.data)),
    restore: (id) => request("POST", `/admin/users/${id}/restore`).then((r) => normalizeUser(r.data)),
    forceDelete: (id) => request("DELETE", `/admin/users/${id}/force`),
    syncRoles: (id, roles) => request("PUT", `/admin/users/${id}/roles`, { body: { roles } }).then((r) => normalizeUser(r.data)),
    loginLogs: (id, params) => request("GET", `/admin/users/${id}/login-logs`, { params }).then((r) => ({ items: rows(r), meta: pageMeta(r, params?.per_page) })),
    revokeTokens: (id) => request("DELETE", `/admin/users/${id}/tokens`),
    // فقط تعداد کل برای داشبورد (per_page=1)
    async total(role) {
      const { meta, items } = await this.list({ role, per_page: 1 });
      return meta.total ?? items.length;
    },
  },

  /* مشتریان (ادمین): نیازمند customers.view / create / update */
  customers: {
    // params: { q, status, province_id, city_id, created_from, created_to, sort, direction, page, per_page }
    list: (params) => request("GET", "/admin/customers", { params }).then((r) => listWith(normalizeCustomer)(r, params?.per_page)),
    show: (id) => request("GET", `/admin/customers/${id}`).then((r) => normalizeCustomer(r.data)),
    // name, phone (09xxxxxxxxx)، address، province_id، city_id اجباری؛ email اختیاری
    create: (data) => request("POST", "/admin/customers", { body: data }).then((r) => normalizeCustomer(r.data)),
    // فقط name، email، phone، address قابل‌ویرایش است (استان/شهر در این endpoint نیست)
    update: (id, data) => request("PUT", `/admin/customers/${id}`, { body: data }).then((r) => normalizeCustomer(r.data)),
    async total() {
      const { meta, items } = await this.list({ per_page: 1 });
      return meta.total ?? items.length;
    },
  },

  /* دسته‌بندی‌ها (ادمین): categories.view / create / update / delete — حداکثر ۳ سطح */
  categories: {
    // درخت کامل (فعال و غیرفعال) با children تو در تو
    tree: () => request("GET", "/admin/categories/tree").then((r) => rows(r).map(normalizeCategory)),
    // params: { search, parent_id, is_active, page, per_page }
    list: (params) => request("GET", "/admin/categories", { params }).then((r) => listWith(normalizeCategory)(r, params?.per_page)),
    show: (id) => request("GET", `/admin/categories/${id}`).then((r) => normalizeCategory(r.data)),
    // name و slug اجباری؛ parent_id (null = ریشه)، sort_order (۰ تا ۶۵۵۳۵)، is_active
    create: (data) => request("POST", "/admin/categories", { body: data }).then((r) => normalizeCategory(r.data)),
    update: (id, data) => request("PATCH", `/admin/categories/${id}`, { body: data }).then((r) => normalizeCategory(r.data)),
    // خطای 409: category_has_children | category_has_products
    destroy: (id) => request("DELETE", `/admin/categories/${id}`),
  },

  /* پلن‌های گارانتی (ادمین): warranties.view / create / update / delete */
  warrantyPlans: {
    // params: { search, type: product|installation, is_active, page, per_page }
    list: (params) => request("GET", "/admin/warranty-plans", { params }).then((r) => listWith(normalizeWarrantyPlan)(r, params?.per_page)),
    show: (id) => request("GET", `/admin/warranty-plans/${id}`).then((r) => normalizeWarrantyPlan(r.data)),
    // type، name، duration_months (۱ تا ۲۴۰) اجباری؛ checkup_interval_months فقط برای installation
    create: (data) => request("POST", "/admin/warranty-plans", { body: data }).then((r) => normalizeWarrantyPlan(r.data)),
    // type تغییرپذیر نیست و نباید ارسال شود
    update: (id, data) => request("PATCH", `/admin/warranty-plans/${id}`, { body: data }).then((r) => normalizeWarrantyPlan(r.data)),
    // خطای 409 warranty_plan_in_use: پلن به محصولی وصل است
    destroy: (id) => request("DELETE", `/admin/warranty-plans/${id}`),
  },

  /* محصولات (ادمین): products.view / create / update / delete */
  products: {
    // params: { search, category_id, is_active, unit, in_stock, page, per_page }
    list: (params) => request("GET", "/admin/products", { params }).then((r) => listWith(normalizeProduct)(r, params?.per_page)),
    // شامل images و warranty_plans
    show: (id) => request("GET", `/admin/products/${id}`).then((r) => normalizeProduct(r.data)),
    // category_id، name، slug، price اجباری؛ sku، description، specs (شیء)، stock_quantity، unit، is_active
    create: (data) => request("POST", "/admin/products", { body: data }).then((r) => normalizeProduct(r.data)),
    update: (id, data) => request("PATCH", `/admin/products/${id}`, { body: data }).then((r) => normalizeProduct(r.data)),
    destroy: (id) => request("DELETE", `/admin/products/${id}`),
    // یک تصویر JPEG/PNG/WebP تا ۵ مگابایت (حداکثر ۸ تصویر؛ خطای product_image_limit)
    uploadImage: (id, file) => request("POST", `/admin/products/${id}/images`, { body: toFormData({ image: file }) }).then((r) => normalizeProductImage(r.data)),
    // شناسه‌ی همه‌ی تصویرهای فعلی به ترتیب دلخواه
    reorderImages: (id, imageIds) => request("PATCH", `/admin/products/${id}/images/reorder`, { body: { image_ids: imageIds } }).then((r) => rows(r).map(normalizeProductImage)),
    deleteImage: (id, imageId) => request("DELETE", `/admin/products/${id}/images/${imageId}`),
    // جایگزینی کامل پلن‌ها؛ items: [{ warranty_plan_id, price_type: fixed|percent, price_value }]
    setWarrantyPlans: (id, items) => request("PUT", `/admin/products/${id}/warranty-plans`, { body: { items } }).then((r) => {
      planListeners.forEach((fn) => fn(Number(id)));
      return normalizeProduct(r.data);
    }),
  },

  /* نیروی کار (workforce): نصاب‌ها و هنرجوها یک مدل‌اند و فقط مسیر فرق دارد */
  workforce: {
    technicians: workforceApi("technicians"),
    learners: workforceApi("learners"),
  },
  // میان‌بر قدیمی: همان workforce.technicians
  get technicians() { return this.workforce.technicians; },

  /* ─── بخش‌های جدید (پاسخ‌ها با همان نام فیلدهای API) ─── */
  dashboard: () => get("/admin/dashboard"),
  roles: () => get("/auth/roles"),
  catalogProducts: (params) => paged("/catalog/products", params),
  provinces: () => get("/provinces"),
  cities: (provinceId) => get(`/provinces/${provinceId}/cities`),
  activityLogs: (params) => paged("/admin/activity-logs", params),
  qrCodes: {
    list: (params) => paged("/admin/qr-codes", params),
    show: (id) => get(`/admin/qr-codes/${id}`),
    generate: (body) => post("/admin/qr-codes/generate", body),
    deactivate: (id) => post(`/admin/qr-codes/${id}/deactivate`),
    reactivate: (id) => post(`/admin/qr-codes/${id}/reactivate`),
    lookup: (code) => get(`/qr/${encodeURIComponent(code)}`),
  },
  invoices: {
    list: (params) => paged("/admin/invoices", params),
    show: (id) => get(`/admin/invoices/${id}`),
    create: (body) => post("/admin/invoices", body),
    // action: submit | approve | reject
    action: (id, action) => post(`/admin/invoices/${id}/${action}`),
    pay: (id, body) => post(`/admin/invoices/${id}/payments/manual`, body),
    // action: refund | cancel
    payment: (paymentId, action) => post(`/admin/payments/${paymentId}/${action}`),
  },
  warehouses: {
    list: () => get("/admin/warehouses"),
    create: (body) => post("/admin/warehouses", body),
    adjust: (id, body) => post(`/admin/warehouses/${id}/adjust`, body),
  },
  installationRequests: {
    list: () => get("/admin/installation-requests"),
    approve: (id, note) => post(`/admin/installation-requests/${id}/approve`, { note }),
    reject: (id, note) => post(`/admin/installation-requests/${id}/reject`, { note }),
    createPackage: (id, body) => post(`/admin/installation-requests/${id}/package`, body),
    createMission: (packageId, body) => post(`/admin/installation-packages/${packageId}/missions`, body),
  },
  installations: {
    list: (params) => paged("/admin/installations", params),
    show: (id) => get(`/admin/installations/${id}`),
    create: (body) => post("/admin/installations", body),
    update: (id, body) => request("PATCH", `/admin/installations/${id}`, { body }).then((r) => r.data),
    // action: complete | skip
    checkup: (id, checkupId, action, notes) => post(`/admin/installations/${id}/checkups/${checkupId}/${action}`, { notes }),
  },
  customerArea: {
    requests: () => get("/customer/installation-requests"),
    createRequest: (body) => post("/customer/installation-requests", body),
    installations: (params) => paged("/customer/installations", params),
    installation: (code) => get(`/customer/installations/${encodeURIComponent(code)}`),
    invoices: (params) => get("/customer/invoices", params),
    invoice: (id) => get(`/customer/invoices/${id}`),
    // هنوز در بک‌اند نیست (ثبت فاکتور توسط مشتری؛ قیمت را سرور حساب می‌کند)
    createInvoice: (body) => post("/customer/invoices", body),
    // کل پاسخ برمی‌گردد: { data: payment, gateway }
    pay: (id, body) => request("POST", `/customer/invoices/${id}/payments`, { body }),
  },
  missions: {
    list: () => get("/workforce/missions"),
    // action: accept | reject | start | complete
    action: (id, action, body) => post(`/workforce/missions/${id}/${action}`, body),
    addPhoto: (id, body) => post(`/workforce/missions/${id}/photos`, body),
    addPart: (id, body) => post(`/workforce/missions/${id}/parts`, body),
  },

  /* ─── آمار داشبورد؛ سری درخواست‌ها هنوز محلی است ─── */
  async getDashboardStats() {
    // تعداد مشتریان و نصابان از API؛ اگر دسترسی نبود null
    const safe = (p) => p.catch(() => null);
    const [customers, technicians] = await Promise.all([safe(this.customers.total()), safe(this.workforce.technicians.total("approved"))]);
    return { customers, technicians };
  },

  async getSiteStats(days = 30) {
    return requestSeries(getState().missions, days);
  },
};

// پیام خطا برای نمایش به کاربر
export const apiErrorMessage = (err, fallback = "خطا در ارتباط با سرور") => err?.message || fallback;
