import { toLatinDigits } from "./format";

// slug مجاز API: حروف کوچک لاتین یا فارسی، عدد و خط‌تیره
export const slugify = (text = "") =>
  toLatinDigits(String(text))
    .trim()
    .toLowerCase()
    .replace(/[\u200c\s_]+/g, "-")
    .replace(/[^a-z0-9\u0600-\u06ff-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
