import React from "react";
import { CheckCircle2, Clock } from "lucide-react";

export const STAGE_TOTAL = 4;
export const isDone = (r) => r.stage >= STAGE_TOTAL;
export const faNum = (n) => Number(n || 0).toLocaleString("fa-IR");
export const initialOf = (name) => (String(name || "").trim()[0] || "؟");

/** لینک پیگیری داخل پنل؛ کد encode می‌شود */
export const trackHref = (r) => `/my/track?code=${encodeURIComponent(r.ref)}`;

/** نوار ۴ مرحله‌ای وضعیت درخواست */
export function StageTrack({ stage, label }) {
  return (
    <div className="p-up-track" role="img" aria-label={`مرحله ${faNum(stage)} از ${faNum(STAGE_TOTAL)}: ${label}`}>
      {Array.from({ length: STAGE_TOTAL }, (_, i) => {
        const n = i + 1;
        const cls = stage >= STAGE_TOTAL || n < stage ? "is-done" : n === stage ? "is-now" : "";
        return <i key={n} className={cls} />;
      })}
    </div>
  );
}

export function StatusPill({ stage, label }) {
  const done = stage >= STAGE_TOTAL;
  return (
    <span className={`p-up-pill p-up-pill-${done ? "done" : "active"}`}>
      {done ? <CheckCircle2 size={14} /> : <Clock size={14} />} {label}
    </span>
  );
}
