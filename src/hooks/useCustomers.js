import { useMemo } from "react";
import useApiList from "./useApiList";
import { api } from "../services/apiService";

/**
 * مشتریان برای انتخاب در فرم‌ها (فاکتور، پرونده نصب).
 * id = شناسه‌ی حساب کاربر (customer_id در فاکتور و نصب همین است، نه شناسه‌ی پروفایل).
 */
export default function useCustomers() {
  const { items, loading, error } = useApiList(api.customers.list, { per_page: 100, direction: "desc" });
  const customers = useMemo(
    () => items.map((c) => ({ id: c.userId, name: c.user.name, phone: c.user.phone, address: c.address, provinceId: c.provinceId, cityId: c.cityId })),
    [items],
  );
  return { customers, loading, error };
}
