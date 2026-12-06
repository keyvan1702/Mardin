import { PRODUCT_UNITS, specsToText, textToSpecs } from "../services/apiService";
import { slugify } from "../utils/slug";

// فیلدهای فرم محصول (مشترک بین فهرست و صفحه‌ی جزئیات)؛ categoryOptions: [{ value, label }]
export const productFields = (categoryOptions) => [
  { key: "name", label: "نام محصول", type: "text", required: true, maxLen: 200, span: 2 },
  { key: "category_id", label: "دسته‌بندی", type: "select", required: true, options: categoryOptions },
  { key: "unit", label: "واحد", type: "select", required: true, default: "piece", options: Object.entries(PRODUCT_UNITS).map(([value, label]) => ({ value, label })), placeholder: "انتخاب کنید" },
  { key: "price", label: "قیمت", type: "money", required: true },
  { key: "stock_quantity", label: "موجودی انبار", type: "number", default: "0" },
  { key: "slug", label: "شناسه (slug)", type: "text", dir: "ltr", hint: "خالی بماند از نام ساخته می‌شود" },
  { key: "sku", label: "کد کالا (SKU)", type: "text", dir: "ltr", maxLen: 64 },
  { key: "description", label: "توضیحات", type: "textarea", span: 2 },
  { key: "specs", label: "مشخصات فنی", type: "textarea", rows: 4, span: 2, hint: "هر خط یک مورد به‌شکل «عنوان: مقدار»؛ حداکثر ۳۰ مورد" },
  { key: "is_active", label: "فعال (در فروشگاه نمایش داده شود)", type: "switch", default: true, span: 2 },
];

// مقدار اولیه‌ی فرم ویرایش از محصول نرمال‌شده
export const productToRow = (p) => ({
  name: p.name, category_id: p.categoryId ?? "", unit: p.unit, price: p.price, stock_quantity: p.stock,
  slug: p.slug, sku: p.sku, description: p.description, specs: specsToText(p.specs), is_active: p.isActive,
});

// بدنه‌ی درخواست API از مقادیر فرم
export const productPayload = (v) => ({
  category_id: Number(v.category_id),
  name: v.name,
  slug: v.slug || slugify(v.name),
  sku: v.sku || null,
  description: v.description || null,
  specs: textToSpecs(v.specs),
  price: Number(v.price) || 0,
  stock_quantity: Number(v.stock_quantity) || 0,
  unit: v.unit || "piece",
  is_active: !!v.is_active,
});

export const LOW_STOCK = 5;
export const stockState = (stock) => (stock === 0 ? "out" : stock <= LOW_STOCK ? "low" : "ok");
export const STOCK_STATE = {
  ok: { label: "موجود", tone: "success" },
  low: { label: "کم‌موجود", tone: "gold" },
  out: { label: "ناموجود", tone: "danger" },
};
