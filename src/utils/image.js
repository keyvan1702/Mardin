/**
 * برش تصویر به نسبت دقیق (مثلاً ۳:۴ برای عکس نصاب) — سرور نسبت را سخت‌گیرانه چک می‌کند.
 */

// بزرگ‌ترین کادر با نسبت w:h (اعداد صحیح) که در تصویر بگنجد؛ x و y وسط‌چین
export function cropBox(imgW, imgH, rw = 3, rh = 4) {
  if (!imgW || !imgH) return null;
  // ارتفاع مضرب rh تا عرض هم عدد صحیح شود: عرض = ارتفاع × rw / rh
  let h = Math.min(imgH, Math.floor((imgW * rh) / rw));
  h = Math.floor(h / rh) * rh;
  const w = (h * rw) / rh;
  if (w < 1 || h < 1) return null;
  return { x: Math.floor((imgW - w) / 2), y: Math.floor((imgH - h) / 2), w, h };
}

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("فایل تصویر معتبر نیست.")); };
    img.src = url;
  });

/**
 * اگر تصویر از قبل با نسبت دقیق باشد همان فایل برمی‌گردد؛ وگرنه از وسط برش می‌خورد.
 * → { file, cropped }
 */
export async function ensureAspect(file, rw = 3, rh = 4) {
  const img = await loadImage(file);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (w * rh === h * rw) return { file, cropped: false };

  const box = cropBox(w, h, rw, rh);
  if (!box) throw new Error("تصویر برای برش خیلی کوچک است.");

  const canvas = document.createElement("canvas");
  canvas.width = box.w;
  canvas.height = box.h;
  canvas.getContext("2d").drawImage(img, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);

  const isPng = file.type === "image/png";
  const type = isPng ? "image/png" : "image/jpeg";
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
  if (!blob) throw new Error("برش تصویر انجام نشد.");
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  return { file: new File([blob], `${base}.${isPng ? "png" : "jpg"}`, { type }), cropped: true };
}
