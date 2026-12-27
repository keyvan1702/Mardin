import { useMemo } from "react";
import useApiList from "./useApiList";
import { api } from "../services/apiService";

/**
 * محصولات فعال برای انتخاب در فرم‌ها (QR، فاکتور).
 * → { products: [{ id, name, category, price, stock }], loading, error }
 */
export default function useProducts() {
  const { items, loading, error } = useApiList(api.products.list, { is_active: 1, per_page: 100 });
  const products = useMemo(
    () => items.map((p) => ({ id: p.id, name: p.name, category: p.categoryName, price: p.price, stock: p.stock, unit: p.unit })),
    [items],
  );
  return { products, loading, error };
}
