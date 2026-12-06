import { useCallback, useEffect, useMemo, useState } from "react";
import { api, apiErrorMessage } from "../services/apiService";

export const MAX_CATEGORY_DEPTH = 3;

// درخت را به فهرست تخت (به‌ترتیب نمایش) با عمق و مسیر تبدیل می‌کند
export function flattenCategories(tree, depth = 1, trail = []) {
  return tree.flatMap((c) => {
    const path = [...trail, c.name];
    return [{ ...c, depth, path: path.join(" › ") }, ...flattenCategories(c.children || [], depth + 1, path)];
  });
}

/**
 * درخت دسته‌بندی‌ها از API (GET /admin/categories/tree).
 * → { tree, flat, loading, error, reload }
 */
export default function useCategories({ enabled = true } = {}) {
  const [state, setState] = useState({ tree: [], loading: enabled, error: "" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    api.categories
      .tree()
      .then((tree) => alive && setState({ tree, loading: false, error: "" }))
      .catch((e) => alive && setState({ tree: [], loading: false, error: apiErrorMessage(e) }));
    return () => { alive = false; };
  }, [enabled, tick]);

  const flat = useMemo(() => flattenCategories(state.tree), [state.tree]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, flat, reload };
}
