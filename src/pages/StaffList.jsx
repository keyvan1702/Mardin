import React from "react";
import UsersList from "./UsersList";

// کارکنان پنل = کاربران با نقش ادمین، مدیر کل، اپراتور یا حسابدار
const StaffList = () => (
  <UsersList
    title="فهرست کارکنان"
    subtitle="ادمین‌ها، مدیران کل، اپراتورها و حسابدارهای پنل؛ ورود با شماره موبایل و کد پیامکی است"
    singular="کارمند"
    addLabel="کارمند جدید"
    roles={[
      { value: "admin", label: "ادمین" },
      { value: "super-admin", label: "مدیر کل" },
      { value: "operator", label: "اپراتور" },
      { value: "accountant", label: "حسابدار" },
    ]}
  />
);

export default StaffList;
