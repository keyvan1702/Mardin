import React from "react";
import Field from "./Field";
import { useProvinces, useCities } from "../../services/geo";

/** انتخاب استان و شهر از API (GET /provinces ← بدون نیاز به ورود). */
export default function GeoSelect({ province, city, onProvince, onCity, errors = {}, required = true }) {
  const provinces = useProvinces();
  const cities = useCities(province);
  return (
    <div className="p-form-row">
      <Field label="استان" htmlFor="geo-province" required={required} error={errors.province}>
        <select id="geo-province" className="p-select" value={province} aria-invalid={!!errors.province} onChange={(e) => { onProvince(e.target.value); onCity(""); }}>
          <option value="">{provinces.length ? "انتخاب استان" : "در حال دریافت..."}</option>
          {provinces.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
      </Field>
      <Field label="شهر" htmlFor="geo-city" required={required} error={errors.city}>
        <select id="geo-city" className="p-select" value={city} disabled={!province} aria-invalid={!!errors.city} onChange={(e) => onCity(e.target.value)}>
          <option value="">{province ? (cities.length ? "انتخاب شهر" : "در حال دریافت...") : "ابتدا استان را انتخاب کنید"}</option>
          {cities.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </Field>
    </div>
  );
}
