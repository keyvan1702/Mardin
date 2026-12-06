import { useCallback, useEffect, useRef, useState } from "react";
import { apiErrorMessage } from "../services/apiService";

/**
 * فهرست صفحه‌بندی‌شده از یک تابع API.
 * fetcher(params) → { items, meta }  (باید مرجع پایدار باشد، مثلاً api.customers.list)
 * params با JSON مقایسه می‌شود؛ تغییرش درخواست تازه می‌زند و پاسخ‌های قدیمی نادیده گرفته می‌شوند.
 */
export default function useApiList(fetcher, params, { enabled = true } = {}) {
  const key = JSON.stringify(params);
  const [state, setState] = useState({ items: [], meta: null, loading: enabled, error: "" });
  const [tick, setTick] = useState(0);
  const reqId = useRef(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: true, error: "" }));
    fetcher(JSON.parse(key))
      .then(({ items, meta }) => id === reqId.current && setState({ items, meta, loading: false, error: "" }))
      .catch((err) => id === reqId.current && setState((s) => ({ ...s, items: [], loading: false, error: apiErrorMessage(err) })));
    return () => { reqId.current += 1; };
  }, [fetcher, key, enabled, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
