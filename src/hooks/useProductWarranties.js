import { useEffect, useState } from "react";
import { api, apiErrorMessage, onProductPlansChange } from "../services/apiService";

/**
 * پلن‌های گارانتی هر محصول. فهرست /admin/products آن‌ها را برنمی‌گرداند، پس تک‌تک خوانده و نگه داشته می‌شوند.
 * → { plans: { [productId]: [...] }, loading, error }
 */
const cache = new Map();
onProductPlansChange((id) => cache.delete(id));

export default function useProductWarranties(ids) {
  const key = ids.join(",");
  const [state, setState] = useState({ plans: {}, loading: false, error: "" });

  useEffect(() => {
    const list = key ? key.split(",").map(Number) : [];
    let alive = true;
    const snapshot = () => Object.fromEntries(list.filter((id) => cache.has(id)).map((id) => [id, cache.get(id)]));
    const queue = list.filter((id) => !cache.has(id));
    setState({ plans: snapshot(), loading: queue.length > 0, error: "" });
    let error = "";
    const worker = async () => {
      while (alive && queue.length && !error) {
        const id = queue.shift();
        try {
          cache.set(id, (await api.products.show(id)).warrantyPlans);
          if (alive) setState((s) => ({ ...s, plans: snapshot() }));
        } catch (e) {
          error = apiErrorMessage(e);
        }
      }
    };
    Promise.all([worker(), worker(), worker()]).then(() => alive && setState({ plans: snapshot(), loading: false, error }));
    return () => { alive = false; };
  }, [key]);

  return state;
}
