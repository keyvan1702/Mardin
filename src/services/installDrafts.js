import { useSyncExternalStore } from "react";

/**
 * پرونده‌های نصبِ بدون QR.
 * POST /admin/installations کد QR را اجباری می‌خواهد و مسیر «اتصال QR» ندارد؛ پس تا وقتی کد وصل نشده
 * پرونده فقط در همین مرورگر می‌ماند و با اتصال QR روی سرور ثبت می‌شود.
 */
const KEY = "mardin_install_drafts";
const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
};
let drafts = read();
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

// اگر ذخیره نشود خطا می‌دهد تا پرونده بی‌صدا گم نشود
function save(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { throw new Error("ذخیره در مرورگر انجام نشد؛ فضای مرورگر را بررسی کنید."); }
  drafts = next;
  emit();
}
window.addEventListener("storage", (e) => { if (e.key === KEY) { drafts = read(); emit(); } });

export const useInstallDrafts = () => useSyncExternalStore(subscribe, () => drafts);

export const installDrafts = {
  // { body (بدنه‌ی API بدون qr_code), customerName, products, serviceName }
  add: (draft) => save([{ ...draft, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }, ...drafts]),
  patchBody: (id, body, extra) => save(drafts.map((d) => (d.id === id ? { ...d, ...extra, body: { ...d.body, ...body } } : d))),
  remove: (id) => save(drafts.filter((d) => d.id !== id)),
};
