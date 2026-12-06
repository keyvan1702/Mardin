import React from "react";
import WorkforcePage from "../component/workforce/WorkforcePage";

// هنرجوهای دوره‌ها: /admin/learners
const LearnersList = () => (
  <WorkforcePage
    kind="learners"
    module="courses"
    noun="هنرجو"
    title="هنرجوها"
    subtitle="متقاضیان و هنرجویان دوره‌ها؛ با تأیید درخواست، هنرجو فعال می‌شود"
    addLabel="هنرجوی جدید"
  />
);

export default LearnersList;
