import { useEffect, useSyncExternalStore } from "react";
import { request } from "./http";

/**
 * استان‌ها و شهرها (GET /provinces و /provinces/{id}/cities) با کش در حافظه.
 * هر استان فقط یک‌بار دریافت می‌شود؛ با رسیدن داده، کامپوننت‌های وابسته دوباره رندر می‌شوند.
 */
let version = 0;
const listeners = new Set();
const bump = () => { version += 1; listeners.forEach((l) => l()); };
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const rowsOf = (r) => (Array.isArray(r.data) ? r.data : r.data?.data || []);

const RETRY_MS = 5000; // بعد از شکست، تا این مدت دوباره تلاش نمی‌شود (جلوگیری از حلقه‌ی رندر)
const failedAt = new Map();
const recentlyFailed = (k) => Date.now() - (failedAt.get(k) || 0) < RETRY_MS;

let provinces = null; // null = هنوز نیامده
let provincesLoading = false;
const cities = new Map(); // provinceId → [] | undefined
const citiesLoading = new Set();

function loadProvinces() {
  if (provinces || provincesLoading || recentlyFailed("provinces")) return;
  provincesLoading = true;
  request("GET", "/provinces", { auth: false })
    .then((r) => { provinces = rowsOf(r).map((p) => ({ value: String(p.id), label: p.name })); })
    .catch(() => { failedAt.set("provinces", Date.now()); })
    .finally(() => { provincesLoading = false; bump(); });
}

function loadCities(pid) {
  const k = `city:${pid}`;
  if (!pid || cities.has(String(pid)) || citiesLoading.has(String(pid)) || recentlyFailed(k)) return;
  citiesLoading.add(String(pid));
  request("GET", `/provinces/${pid}/cities`, { auth: false })
    .then((r) => cities.set(String(pid), rowsOf(r).map((c) => ({ value: String(c.id), label: c.name }))))
    .catch(() => { failedAt.set(k, Date.now()); })
    .finally(() => { citiesLoading.delete(String(pid)); bump(); });
}

// خواندن همگام از کش (و شروع دریافت اگر نیامده)؛ داخل fields فرم‌ها استفاده می‌شود
export const geo = {
  provinces() { loadProvinces(); return provinces || []; },
  cities(pid) { if (!pid) return []; loadCities(pid); return cities.get(String(pid)) || []; },
  provinceName: (id) => (provinces || []).find((p) => p.value === String(id))?.label || "",
  cityName: (pid, id) => (cities.get(String(pid)) || []).find((c) => c.value === String(id))?.label || "",
};

// هر تغییر کش یک شماره‌ی تازه می‌دهد تا کامپوننت دوباره رندر شود
export const useGeoVersion = () => useSyncExternalStore(subscribe, () => version);

export function useProvinces() {
  useGeoVersion();
  useEffect(() => { loadProvinces(); }, []);
  return provinces || [];
}

export function useCities(provinceId) {
  useGeoVersion();
  useEffect(() => { loadCities(provinceId); }, [provinceId]);
  return provinceId ? cities.get(String(provinceId)) || [] : [];
}
