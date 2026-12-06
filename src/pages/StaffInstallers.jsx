import React from "react";
import WorkforcePage from "../component/workforce/WorkforcePage";

// نصاب‌ها: /admin/technicians
const StaffInstallers = () => (
  <WorkforcePage
    kind="technicians"
    module="installers"
    noun="نصاب"
    title="نصاب‌ها"
    subtitle="درخواست‌ها و نصابان ثبت‌شده؛ با تأیید درخواست، نصاب فعال می‌شود"
    addLabel="نصاب جدید"
  />
);

export default StaffInstallers;
