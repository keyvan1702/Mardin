// محاسبه‌ی خودکار وضعیت گارانتی محصول

const addMonths = (date, months) => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
};

const iso = (d) => d.toISOString().slice(0, 10);
const at = (isoDate) => new Date(`${isoDate}T12:00:00`);

// تاریخ نسبت به امروز (برای داده‌ی نمایشی که همیشه معتبر بماند)
export const daysFromNow = (n) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return iso(d);
};

// { end, days, status: active | expiring (≤ ۳۰ روز) | expired }
export function warrantyInfo(installedAt, months, now = new Date()) {
  const end = addMonths(at(installedAt), months);
  const days = Math.ceil((end - now) / 86400000);
  return { end: iso(end), days, status: days < 0 ? "expired" : days <= 30 ? "expiring" : "active" };
}

// نزدیک‌ترین سرویس دوره‌ای بعدی
export function nextService(installedAt, everyMonths, now = new Date()) {
  let i = 1;
  let d = addMonths(at(installedAt), everyMonths);
  while (d <= now && i < 240) {
    i += 1;
    d = addMonths(at(installedAt), everyMonths * i);
  }
  return iso(d);
}

export const WARRANTY_STATUS = {
  active: { label: "فعال", tone: "success" },
  expiring: { label: "رو به پایان", tone: "gold" },
  expired: { label: "پایان‌یافته", tone: "danger" },
  none: { label: "بدون گارانتی", tone: "slate" },
};

// وضعیت از روی تاریخ پایان؛ بدون تاریخ = بدون گارانتی
export function statusOfEnd(endsAt, now = new Date()) {
  if (!endsAt) return { end: null, days: null, status: "none" };
  const end = String(endsAt).slice(0, 10);
  const days = Math.ceil((at(end) - now) / 86400000);
  return { end, days, status: days < 0 ? "expired" : days <= 30 ? "expiring" : "active" };
}

// گارانتی محصول‌های یک پرونده‌ی نصب (پاسخ API)؛ دیرترین پایان + نوبت سرویس دوره‌ای بعدی
export function installationWarranty(x, now = new Date()) {
  const ends = (x.items || []).map((i) => i.warranty?.ends_at).filter(Boolean).sort().pop();
  const next = (x.checkups || []).filter((c) => c.status === "scheduled").map((c) => c.due_date).sort()[0] || null;
  return { ...statusOfEnd(ends, now), next };
}

// هر محصولِ دارای گارانتی، یک ردیف
export const productWarranties = (installations) =>
  installations.flatMap((x) =>
    (x.items || [])
      .filter((i) => i.warranty?.ends_at)
      .map((i) => ({
        id: `${x.id}-${i.id}`, installationId: x.id, customer: x.customer?.name || "—", product: i.product_name,
        installedAt: x.installed_at?.slice(0, 10), qrStatus: x.qr?.status, w: statusOfEnd(i.warranty.ends_at),
      })),
  );
