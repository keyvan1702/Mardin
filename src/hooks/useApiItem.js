import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage } from "../services/apiService";

// یک رکورد از API؛ fetcher(id) باید مرجع پایدار باشد (مثلاً api.invoices.show)
export default function useApiItem(fetcher, id) {
  const [state, setState] = useState({ item: null, loading: !!id, error: "" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!id) return undefined;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    fetcher(id)
      .then((item) => alive && setState({ item, loading: false, error: "" }))
      .catch((err) => alive && setState({ item: null, loading: false, error: apiErrorMessage(err) }));
    return () => { alive = false; };
  }, [fetcher, id, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
