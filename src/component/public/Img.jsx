import React, { useState } from "react";
import { ImageOff } from "lucide-react";

/**
 * تصویر با جایگزین: اگر آدرس خالی یا لود نشود (مثلاً فیلتر شدن سرویس تصویر) به‌جای آیکن شکسته
 * یک بلوک طرح‌دار نشان می‌دهد و چیدمان به‌هم نمی‌ریزد. داخل .p-media قرار می‌گیرد.
 */
export default function Img({ src, alt = "", dark = false, ...rest }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className={`p-ph ${dark ? "p-ph-dark" : ""}`} role="img" aria-label={alt}><ImageOff size={28} aria-hidden="true" /></div>;
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} {...rest} />;
}

// قاب تصویر با نسبت ثابت
// nested=true: داخل یک عنصر .p-media دیگر (مثلاً لینک) فقط خود تصویر را می‌گذارد
export const Media = ({ src, alt, ratio = "4-3", dark, className = "", nested = true, children }) =>
  nested ? <><Img src={src} alt={alt} dark={dark} />{children}</> : (
    <div className={`p-media p-ratio-${ratio} ${className}`}><Img src={src} alt={alt} dark={dark} />{children}</div>
  );
