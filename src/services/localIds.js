/**
 * شناسه‌هایی که API فقط یک بار (در پاسخ ثبت) برمی‌گرداند و فهرستی برایشان ندارد:
 * پرداخت‌های دستی هر فاکتور و بسته‌ی نصب هر درخواست. در همین مرورگر نگه داشته می‌شوند.
 */
const read = (key) => {
  try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
};
export const localMap = (key) => ({
  get: (id) => read(key)[id],
  set(id, value) {
    try { localStorage.setItem(key, JSON.stringify({ ...read(key), [id]: value })); } catch { /* حافظه پر یا بسته است */ }
  },
});
export const paymentStore = localMap("mardin_payments");
export const packageStore = localMap("mardin_install_packages");
