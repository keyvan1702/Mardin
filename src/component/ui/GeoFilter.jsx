import React from "react";
import { useCities, useProvinces } from "../../services/geo";

// فیلتر استان + شهر برای نوار ابزار فهرست‌ها؛ با تغییر استان، شهر خالی می‌شود
const GeoFilter = ({ province, city, onChange }) => {
  const provinces = useProvinces();
  const cities = useCities(province);
  return (
    <>
      <select className="toolselect" aria-label="فیلتر استان" value={province} onChange={(e) => onChange({ province: e.target.value, city: "" })}>
        <option value="">همه‌ی استان‌ها</option>
        {provinces.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
      </select>
      <select className="toolselect" aria-label="فیلتر شهر" value={city} disabled={!province} onChange={(e) => onChange({ province, city: e.target.value })}>
        <option value="">{province ? "همه‌ی شهرها" : "ابتدا استان"}</option>
        {cities.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
      </select>
    </>
  );
};

export default GeoFilter;
