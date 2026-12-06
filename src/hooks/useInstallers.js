import { useMemo } from "react";
import useApiList from "./useApiList";
import { api } from "../services/apiService";

/**
 * نصاب‌های تأییدشده برای انتخاب در فرم‌ها (تخصیص مأموریت، سابقه‌ی تعمیر، QR).
 * نصاب = workforce با approval_status=approved. id شناسه‌ی workforce است؛ userId شناسه‌ی حساب.
 * → { installers: [{ id, userId, name, phone, status }], loading, error }
 */
export default function useInstallers() {
  const { items, loading, error } = useApiList(api.workforce.technicians.list, { approval_status: "approved", per_page: 100, direction: "desc" });
  const installers = useMemo(
    () => items.map((w) => ({ id: w.id, userId: w.userId, name: w.user.name, phone: w.user.phone, status: w.user.status })),
    [items],
  );
  return { installers, loading, error };
}
