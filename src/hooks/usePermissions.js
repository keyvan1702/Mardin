import { useMemo } from "react";
import { useStore } from "../services/store";
import useSessionUser from "./useSessionUser";
import { ROLE_LABELS, can, canAccess, canEdit, normalizeRole, sessionCan } from "../utils/permissions";

// نقش و دسترسی‌های کاربر واردشده
export default function usePermissions() {
  const user = useSessionUser();
  const role = normalizeRole(user?.role);
  const matrix = useStore((s) => s.access); // با تغییر ماتریس دسترسی دوباره محاسبه شود
  return useMemo(
    () => ({
      userId: user?.id ?? null,
      role,
      roleLabel: ROLE_LABELS[role],
      canWrite: can(role, "write"),
      canManageUsers: can(role, "manageUsers"),
      access: (module) => canAccess(role, module), // آیا بخش را می‌بیند؟
      edit: (module) => canEdit(role, module), // آیا می‌تواند تغییر دهد؟
      has: (permission) => sessionCan(user, permission), // permission سرور (مثل users.view)
      isSuperAdmin: !!user?.roles?.includes("super-admin"),
    }),
    [user?.id, role, matrix],
  );
}
