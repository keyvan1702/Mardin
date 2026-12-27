import React from "react";
import Badge from "../table/Badge";
import { tofa } from "../../utils/format";

// پلن‌های گارانتی وصل‌شده به یک محصول؛ plans = undefined یعنی هنوز در حال دریافت
const PlanChips = ({ plans }) => {
  if (!plans) return <span className="muted">...</span>;
  if (!plans.length) return <span className="muted">بدون گارانتی</span>;
  return (
    <span className="badgerow">
      {plans.map((w) => (
        <Badge key={w.planId} tone="success">{w.plan ? `${w.plan.name} • ${tofa(w.plan.durationMonths)} ماه` : `پلن ${w.planId}`}</Badge>
      ))}
    </span>
  );
};

export default PlanChips;
