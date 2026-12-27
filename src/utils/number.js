import { toLatinDigits } from "./format";

// مبلغ صحیح (تومان) از ورودی فارسی/لاتین با جداکننده
export const toInt = (v) => Number(toLatinDigits(v).replace(/[^0-9]/g, "")) || 0;
// تعداد/متراژ تا دو رقم اعشار
export const toQty = (v) => {
  const n = Number(toLatinDigits(v).replace(/[٫/]/g, ".").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};
