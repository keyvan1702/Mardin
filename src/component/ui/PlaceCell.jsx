import React from "react";
import { geo, useCities, useProvinces } from "../../services/geo";

// «استان / شهر» برای یک ردیف؛ اگر API نام نفرستاده باشد از روی شناسه از کش استان/شهرها پیدا می‌شود
const PlaceCell = ({ provinceId, cityId, province, city }) => {
  useProvinces();
  useCities(provinceId);
  const p = province || (provinceId ? geo.provinceName(provinceId) : "");
  const c = city || (provinceId && cityId ? geo.cityName(provinceId, cityId) : "");
  const text = [p, c].filter(Boolean).join(" / ");
  return text ? <span>{text}</span> : <span className="muted">—</span>;
};

export default PlaceCell;
