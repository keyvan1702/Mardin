import { useEffect, useState } from "react";

/**
 * اجرای یک تابع async سایت عمومی و نگهداری { data, loading, error }.
 * deps هر بار عوض شود دوباره اجرا می‌شود.
 */
export default function usePublicData(fn, deps = [], initial = null) {
  const [state, setState] = useState({ data: initial, loading: true, error: "" });
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    Promise.resolve()
      .then(fn)
      .then((data) => alive && setState({ data, loading: false, error: "" }))
      .catch((e) => alive && setState({ data: initial, loading: false, error: e?.message || "خطا در دریافت اطلاعات" }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
