import React from "react";

/* آیکن‌های خطی دستگاه‌ها (قلم نازک، هم‌خانواده با طرح مرجع) */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
export const DEVICE_ART = {
  canopy: (<svg viewBox="0 0 64 64" {...S}><path d="M8 24l5-12h38l5 12z" /><path d="M8 24c0 4 4 5.5 6.7 5.5S21 28 21 24c0 4 3 5.5 5.5 5.5S32 28 32 24c0 4 3 5.5 5.5 5.5S43 28 43 24c0 4 3 5.5 6.3 5.5S56 28 56 24" /><path d="M32 29.5V56M22 56h20" /><path d="M20 12l-2 12M32 12v12M44 12l2 12" opacity=".55" /></svg>),
  shutter: (<svg viewBox="0 0 64 64" {...S}><rect x="12" y="10" width="40" height="5" rx="2" /><path d="M14 15v36M50 15v36M14 51h36" /><path d="M16 21h32M16 27h32M16 33h32M16 39h32M16 45h32" opacity=".7" /></svg>),
  gate: (<svg viewBox="0 0 64 64" {...S}><rect x="12" y="8" width="40" height="48" rx="2" /><path d="M32 8v48M12 14h40" /><path d="M16 20h12v32H16zM36 20h12v32H36z" opacity=".6" /><path d="M30.4 33v6M33.6 33v6" /></svg>),
  other: (<svg viewBox="0 0 64 64" {...S}><rect x="11" y="11" width="18" height="18" rx="5" /><rect x="35" y="11" width="18" height="18" rx="5" /><rect x="11" y="35" width="18" height="18" rx="5" /><path d="M44 36v16M36 44h16" /></svg>),
};


/* کلید آیکن مناسب برای نام یک دسته‌بندی */
export const deviceKeyFor = (name = "") => (/کرکره/.test(name) ? "shutter" : /درب/.test(name) ? "gate" : /سایبان/.test(name) ? "canopy" : "other");
