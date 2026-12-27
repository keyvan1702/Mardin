// برچسب وضعیت‌ها و نوع‌های API (فاکتور، QR)
export const INVOICE_TYPES = { sale: "فروش", installation: "نصب", repair: "تعمیر", proforma: "پیش‌فاکتور" };

export const INVOICE_STATUS = {
  draft: { label: "پیش‌نویس", tone: "slate" },
  submitted: { label: "ارسال‌شده", tone: "info" },
  under_review: { label: "در حال بررسی", tone: "info" },
  approved: { label: "تأییدشده", tone: "success" },
  awaiting_payment: { label: "در انتظار پرداخت", tone: "gold" },
  partially_paid: { label: "بخشی پرداخت‌شده", tone: "gold" },
  paid: { label: "پرداخت‌شده", tone: "success" },
  rejected: { label: "ردشده", tone: "danger" },
  cancelled: { label: "لغوشده", tone: "danger" },
};

export const ITEM_TYPES = { product: "محصول", service: "خدمت", extra_cost: "هزینه‌ی اضافه" };

export const PAYMENT_METHODS = { cash: "نقدی", card_transfer: "کارت به کارت", manual: "سایر (دستی)" };

export const QR_STATUS = {
  unused: { label: "استفاده‌نشده", tone: "info" },
  assigned: { label: "تخصیص‌یافته", tone: "success" },
  deactivated: { label: "غیرفعال", tone: "slate" },
};

export const CHECKUP_STATUS = {
  scheduled: { label: "زمان‌بندی‌شده", tone: "info" },
  done: { label: "انجام‌شده", tone: "success" },
  missed: { label: "ازدست‌رفته", tone: "danger" },
  skipped: { label: "صرف‌نظرشده", tone: "slate" },
};
