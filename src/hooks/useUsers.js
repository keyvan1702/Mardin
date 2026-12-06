import { useCallback, useEffect, useRef, useState } from "react";
import { api, apiErrorMessage } from "../services/apiService";

/**
 * فهرست کاربران از API (GET /admin/users).
 * params: { q, role, page, per_page, direction, created_from, created_to }
 * enabled=false یعنی فعلاً درخواست نزن.
 */
export default function useUsers(params, { enabled = true } = {}) {
  const key = JSON.stringify(params);
  const [state, setState] = useState({ users: [], meta: null, loading: enabled, error: "" });
  const [tick, setTick] = useState(0);
  const reqId = useRef(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: true, error: "" }));
    api.users
      .list(JSON.parse(key))
      .then(({ items, meta }) => id === reqId.current && setState({ users: items, meta, loading: false, error: "" }))
      .catch((err) => id === reqId.current && setState((s) => ({ ...s, loading: false, error: apiErrorMessage(err) })));
    return () => { reqId.current += 1; };
  }, [key, enabled, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
