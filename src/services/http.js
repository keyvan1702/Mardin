import { API_URL } from "../config";

/**
 * کلاینت HTTP ساده (fetch). همه‌ی پاسخ‌های API قالب { success, message, data } دارند.
 * خطاها به ApiError تبدیل می‌شوند: status، message فارسی و errors فیلدها (برای ۴۲۲).
 */
export class ApiError extends Error {
  constructor(message, { status = 0, errors = {}, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.data = data;
  }
}

let getToken = () => null;
let onUnauthorized = () => {};
export const setTokenGetter = (fn) => { getToken = fn; };
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

const qs = (params) => {
  const sp = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") sp.append(k, v);
  });
  const s = sp.toString();
  return s ? `?${s}` : "";
};

// اولین پیام خطای اعتبارسنجی
const firstError = (errors) => {
  const v = errors && Object.values(errors)[0];
  return Array.isArray(v) ? v[0] : typeof v === "string" ? v : null;
};

// پیام فارسی برای کدهای خطای API (فیلد code در پاسخ‌های خطا)
const CODE_MESSAGES = {
  unauthenticated: "نشست شما منقضی شده است؛ دوباره وارد شوید.",
  invalid_credentials: "ایمیل یا رمز عبور درست نیست.",
  account_suspended: "حساب شما معلق شده است.",
  account_unavailable: "این حساب در دسترس نیست.",
  account_locked: "ورودهای ناموفق زیاد بوده؛ کمی بعد دوباره تلاش کنید.",
  otp_cooldown: "کمی صبر کنید و دوباره کد بگیرید.",
  otp_hourly_limit: "تعداد درخواست کد زیاد بوده؛ کمی بعد دوباره تلاش کنید.",
  sms_failed: "ارسال پیامک انجام نشد؛ دوباره تلاش کنید.",
  otp_invalid: "کد نادرست است یا منقضی شده.",
  otp_too_many_attempts: "تلاش‌های اشتباه زیاد بود؛ کد جدید بگیرید.",
  otp_locked: "به‌دلیل تلاش‌های ناموفق زیاد، این شماره موقتاً قفل شده است.",
  too_many_attempts: "تلاش‌های ناموفق زیاد بود؛ کمی بعد دوباره تلاش کنید.",
  registration_token_invalid: "نشست ثبت‌نام منقضی شده؛ دوباره شماره را تأیید کنید.",
  phone_taken: "این شماره قبلاً ثبت شده است.",
  phone_unchanged: "این شماره همین‌الان شماره‌ی شماست.",
  phone_unavailable: "این شماره قابل استفاده نیست.",
  files_required: "رزومه و عکس را بارگذاری کنید.",
  upload_failed: "ذخیره‌ی فایل انجام نشد؛ دوباره تلاش کنید.",
  file_not_found: "فایل پیدا نشد.",
  reset_token_invalid: "کد بازیابی نامعتبر است یا منقضی شده.",
  current_password_required: "رمز فعلی را وارد کنید.",
  current_password_incorrect: "رمز فعلی درست نیست.",
  password_same: "رمز جدید باید با رمز فعلی فرق کند.",
  password_incorrect: "رمز عبور درست نیست.",
  email_missing: "ابتدا برای حساب یک ایمیل ثبت کنید.",
  contact_required: "ایمیل یا شماره‌ی موبایل لازم است.",
  reauth_code_unavailable: "تأیید با شماره‌ی فعلی برای این حساب ممکن نیست.",
  last_super_admin: "آخرین مدیر کل را نمی‌شود حذف، معلق یا تنزل داد.",
  workforce_role_requires_approval: "نقش نصاب و هنرجو فقط با تأیید درخواست همکاری داده می‌شود.",
  role_grant_forbidden: "فقط مدیر کل می‌تواند این نقش را بدهد.",
  application_not_pending: "فقط درخواست‌های «در انتظار» قابل بررسی‌اند.",
  application_pending: "درخواست شما در حال بررسی است.",
  application_approved: "این درخواست قبلاً تأیید شده است.",
  application_not_allowed: "برای این نقش نمی‌توانید درخواست بدهید.",
  category_has_children: "این دسته زیردسته دارد؛ ابتدا زیردسته‌ها را حذف یا جابه‌جا کنید.",
  category_has_products: "در این دسته محصول وجود دارد؛ ابتدا محصولات را جابه‌جا کنید.",
  category_parent_invalid: "دسته‌ی والد نامعتبر است (حلقه یا بیش از سه سطح).",
  warranty_plan_in_use: "این پلن به محصولی وصل است؛ ابتدا از محصول جدا کنید.",
  product_image_limit: "هر محصول حداکثر ۸ تصویر دارد.",
  product_image_delete_failed: "حذف فایل تصویر انجام نشد؛ دوباره تلاش کنید.",
  too_many_requests: "تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کنید.",
  invoice_status_transition_invalid: "در وضعیت فعلی فاکتور این کار ممکن نیست.",
  qr_code_not_available: "این کد QR آزاد نیست؛ کد دیگری انتخاب کنید.",
  forbidden: "دسترسی لازم برای این کار را ندارید.",
  not_found: "مورد پیدا نشد.",
};

function messageFor(status, json, retryAfter) {
  const server = json?.message;
  const code = json?.code;
  if (code === "validation_failed") return firstError(json?.errors) || server || "اطلاعات واردشده معتبر نیست.";
  if (code && CODE_MESSAGES[code]) {
    const wait = status === 429 && retryAfter && [ "otp_cooldown", "otp_locked", "too_many_requests" ].includes(code);
    return wait ? `${CODE_MESSAGES[code]} (${retryAfter} ثانیه)` : CODE_MESSAGES[code];
  }
  switch (status) {
    case 401: return server || "نشست شما منقضی شده است؛ دوباره وارد شوید.";
    case 403: return "دسترسی لازم برای این کار را ندارید.";
    case 404: return "مورد پیدا نشد.";
    case 409: return server || "این مورد قبلاً ثبت شده است.";
    case 422: return firstError(json?.errors) || server || "اطلاعات واردشده معتبر نیست.";
    case 429: return retryAfter ? `تعداد درخواست‌ها زیاد است؛ ${retryAfter} ثانیه‌ی دیگر دوباره تلاش کنید.` : "تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کنید.";
    case 503: return server || "سرویس پیامک در دسترس نیست؛ کمی بعد دوباره تلاش کنید.";
    default: return server || "خطایی رخ داد؛ دوباره تلاش کنید.";
  }
}

const isForm = (b) => typeof FormData !== "undefined" && b instanceof FormData;

export async function request(method, path, { params, body, auth = true, signal } = {}) {
  const headers = { Accept: "application/json" };
  // FormData: مرورگر خودش Content-Type (با boundary) را می‌گذارد
  if (body !== undefined && !isForm(body)) headers["Content-Type"] = "application/json";
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}${qs(params)}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm(body) ? body : JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e?.name === "AbortError") throw e;
    throw new ApiError("ارتباط با سرور برقرار نشد. اتصال و آدرس API را بررسی کنید.", { status: 0 });
  }

  let json = null;
  try { json = await res.json(); } catch { /* بدنه‌ی خالی */ }

  if (!res.ok || json?.success === false) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(messageFor(res.status, json, res.headers.get("Retry-After") ?? json?.errors?.retry_after), {
      status: res.status, errors: json?.errors, data: json,
    });
  }
  return json ?? { success: true, data: null };
}

// نام فایل از هدر Content-Disposition (attachment; filename=cv.pdf)
function filenameFrom(res, fallback) {
  const cd = res.headers.get("Content-Disposition") || "";
  const m = cd.match(/filename\*=UTF-8''([^;]+)/i) || cd.match(/filename="?([^";]+)"?/i);
  try { return m ? decodeURIComponent(m[1]) : fallback; } catch { return m ? m[1] : fallback; }
}

/**
 * دریافت فایل خصوصی (نیاز به توکن دارد، پس نمی‌شود مستقیم در <img> یا <a> گذاشت).
 * → { blob, filename }
 */
export async function requestBlob(path, { fallbackName = "file", signal } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: { Accept: "application/pdf, image/jpeg, image/png, image/webp, */*", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      signal,
    });
  } catch (e) {
    if (e?.name === "AbortError") throw e;
    throw new ApiError("ارتباط با سرور برقرار نشد. اتصال و آدرس API را بررسی کنید.", { status: 0 });
  }
  if (!res.ok) {
    let json = null;
    try { json = await res.json(); } catch { /* بدنه‌ی غیر JSON */ }
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(res.status === 404 ? "فایل پیدا نشد." : messageFor(res.status, json, res.headers.get("Retry-After")), { status: res.status });
  }
  return { blob: await res.blob(), filename: filenameFrom(res, fallbackName) };
}
