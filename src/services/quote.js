// قیمت‌ها و مدت گارانتی: فقط همین‌جا ویرایش شوند (تا وقتی API قیمت بدهد).
// ماه‌های گارانتی مقدار نمونه‌اند؛ با اعداد واقعی جایگزین کنید.
export const OPTIONS = {
  blade: { title: "تیغه", items: { aluminum: ["آلومینیوم", 1500000, 12], steel: ["فولاد گالوانیزه", 1800000, 18], polycarbonate: ["پلی‌کربنات", 2500000, 12] } },
  rail: { title: "ریل", items: { galvanized: ["گالوانیزه", 400000, 12], stainless: ["استیل ضدزنگ", 800000, 24] } },
  motor: { title: "موتور", items: { side: ["ساید موتور", 4500000, 24], central: ["سنترال موتور", 6500000, 24], tubular: ["توبولار", 8000000, 18] } },
};
export const EXTRAS = { remote: ["ریموت کنترل", 350000, 6], sensor: ["چشم محافظ", 800000, 12] };
// پکیج نصب قیمت ندارد؛ شرکت بعداً با کاربر تماس می‌گیرد
export const INSTALL_NOTE = "هزینه‌ی نصب در این مبلغ نیست؛ کارشناسان ماردین برای اعلام آن با شما تماس می‌گیرند.";

export const toman = (n) => Math.round(n).toLocaleString("fa-IR");

export const suggest = (w, h) => ({ blade: w > 4 ? "steel" : "aluminum", rail: "galvanized", motor: w * h > 12 ? "central" : "side", remote: true, sensor: h > 3 });

export function buildQuote(w, h, pick, installer) {
  const area = Math.max(w * h, 3);
  const qty = { blade: area, rail: w + 0.4, motor: 1 };
  const units = { blade: "متر مربع", rail: "متر", motor: "عدد" };
  const company = installer === "company";
  const lines = Object.entries(OPTIONS).map(([k, o]) => {
    const [name, price, months] = o.items[pick[k]];
    return { label: `${o.title} ${name}`, qty: qty[k], unit: units[k], unitPrice: price, value: price * qty[k], months: company ? months : 0 };
  });
  Object.entries(EXTRAS).forEach(([k, [name, price, months]]) => pick[k] && lines.push({ label: name, qty: 1, unit: "عدد", unitPrice: price, value: price, months: company ? months : 0 }));
  return { width: w, height: h, installer, pick, lines, total: lines.reduce((s, l) => s + l.value, 0) };
}

// برآورد سریع صفحه‌ی اصلی: ترکیب پیشنهادی، بدون نصب، گرد تا صد هزار تومان
export const quickEstimate = (w, h) => Math.round(buildQuote(w, h, suggest(w, h), "own").total / 100000) * 100000;

const key = (userId) => `mardin_proforma_${userId}`;
export const loadDrafts = (userId) => { try { return JSON.parse(localStorage.getItem(key(userId))) || []; } catch { return []; } };
export const saveDrafts = (userId, list) => localStorage.setItem(key(userId), JSON.stringify(list));

// بدنه‌ی POST /customer/installation-requests
export const orderBody = (d, place) => ({
  province_id: Number(place.province), city_id: Number(place.city), address: place.address.trim(),
  description: [`سفارش خرید — ابعاد ${d.width}×${d.height} متر`, `نصاب: ${d.installer === "own" ? "مشتری (بدون گارانتی)" : "ماردین"}`, ...d.lines.map((l) => `${l.label}: ${toman(l.value)}`), `جمع محصولات: ${toman(d.total)} تومان`, ...(d.installer === "company" ? ["نصب: بدون قیمت؛ با مشتری تماس گرفته شود"] : [])].join("\n"),
});
