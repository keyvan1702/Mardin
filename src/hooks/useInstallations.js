import { useEffect, useState } from "react";
import { api, apiErrorMessage } from "../services/apiService";
import { installationWarranty } from "../utils/warranty";

const MAX_PAGES = 20;

// همه‌ی پرونده‌های نصب (برای گارانتی و داشبورد)؛ API فیلتر وضعیت گارانتی ندارد، پس سمت مرورگر حساب می‌شود
export default function useInstallations({ enabled = true } = {}) {
  const [state, setState] = useState({ items: [], loading: enabled, error: "" });

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    (async () => {
      const all = [];
      for (let page = 1; page <= MAX_PAGES; page += 1) {
        const { items, meta } = await api.installations.list({ per_page: 100, page });
        all.push(...items);
        if (page >= (meta.lastPage || 1)) break;
      }
      return all.map((x) => ({ ...x, w: installationWarranty(x) }));
    })()
      .then((items) => alive && setState({ items, loading: false, error: "" }))
      .catch((err) => alive && setState({ items: [], loading: false, error: apiErrorMessage(err) }));
    return () => { alive = false; };
  }, [enabled]);

  return state;
}
