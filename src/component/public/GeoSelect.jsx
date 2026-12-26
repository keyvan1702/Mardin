import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Search, X } from "lucide-react";
import Field from "./Field";
import { useProvinces, useCities } from "../../services/geo";
import "../../assets/style/geo.css";

/** انتخابگر با جستجو؛ در موبایل از پایین باز می‌شود. */
function Picker({ id, title, value, options, placeholder, disabled, invalid, onChange }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const current = options.find((o) => String(o.value) === String(value));
  const found = options.filter((o) => o.label.includes(q.trim().replace(/ي/g, "ی").replace(/ك/g, "ک")));
  const close = () => { setOpen(false); setQ(""); };

  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <button type="button" id={id} className="geo-trigger" disabled={disabled} aria-haspopup="dialog" aria-invalid={invalid} onClick={() => setOpen(true)}>
        <span className={current ? "" : "geo-ph"}>{current?.label || placeholder}</span><ChevronDown size={20} />
      </button>
      {open && createPortal(
        <div className="geo-back" onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="geo-sheet" role="dialog" aria-modal="true" aria-label={title}>
            <div className="geo-head"><strong>{title}</strong><button type="button" className="geo-x" aria-label="بستن" onClick={close}><X size={20} /></button></div>
            <label className="geo-search"><Search size={18} /><input autoFocus value={q} placeholder="جستجو..." aria-label="جستجو" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} /></label>
            <div className="geo-list">
              {found.map((o) => {
                const on = String(o.value) === String(value);
                return <button key={o.value} type="button" className={on ? "geo-opt on" : "geo-opt"} aria-pressed={on} onClick={() => { onChange(String(o.value)); close(); }}>{o.label}{on && <Check size={18} />}</button>;
              })}
              {!found.length && <p>موردی پیدا نشد.</p>}
            </div>
          </div>
        </div>,
        document.querySelector(".pub") || document.body,
      )}
    </>
  );
}

/** انتخاب استان و شهر از API (GET /provinces ← بدون نیاز به ورود). */
export default function GeoSelect({ province, city, onProvince, onCity, errors = {}, required = true }) {
  const provinces = useProvinces();
  const cities = useCities(province);
  return (
    <div className="p-form-row">
      <Field label="استان" htmlFor="geo-province" required={required} error={errors.province}>
        <Picker id="geo-province" title="انتخاب استان" value={province} options={provinces} invalid={!!errors.province}
          placeholder={provinces.length ? "انتخاب استان" : "در حال دریافت..."} onChange={(v) => { onProvince(v); onCity(""); }} />
      </Field>
      <Field label="شهر" htmlFor="geo-city" required={required} error={errors.city}>
        <Picker id="geo-city" title="انتخاب شهر" value={city} options={cities} disabled={!province} invalid={!!errors.city}
          placeholder={province ? (cities.length ? "انتخاب شهر" : "در حال دریافت...") : "ابتدا استان را انتخاب کنید"} onChange={onCity} />
      </Field>
    </div>
  );
}
