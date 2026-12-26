import React, { useState } from "react";
import PageHeader from "../component/ui/PageHeader";
import FilterTabs from "../component/ui/FilterTabs";
import Person from "../component/ui/Person";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import Pager from "../component/ui/Pager";
import useApiList from "../hooks/useApiList";
import { api } from "../services/apiService";
import { fmtDateTime, toFaDigits, tofa } from "../utils/format";

const EVENT = {
  created: { label: "ثبت", tone: "success" },
  updated: { label: "ویرایش", tone: "info" },
  deleted: { label: "حذف", tone: "danger" },
};

// لاگ فعالیت‌ها از GET /admin/activity-logs
const ActivityLog = () => {
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const { items, meta, loading, error } = useApiList(api.activityLogs, { event: tab === "all" ? "" : tab, page, per_page: 20 });

  const columns = [
    { key: "created_at", header: "زمان", render: (r) => (r.created_at ? fmtDateTime(r.created_at) : "—") },
    { key: "causer", header: "کاربر", render: (r) => <Person name={r.causer?.name || "سیستم"} /> },
    { key: "event", header: "نوع", render: (r) => <Badge tone={EVENT[r.event]?.tone || "slate"}>{EVENT[r.event]?.label || r.event || "—"}</Badge> },
    { key: "description", header: "فعالیت", render: (r) => <strong>{r.description}</strong> },
    { key: "subject", header: "مورد", render: (r) => <span className="muted">{r.subject_type} {r.subject_id ? toFaDigits(String(r.subject_id)) : ""}</span> },
  ];

  return (
    <div className="modulepage">
      <PageHeader title="لاگ فعالیت‌ها" subtitle="سابقه‌ی تغییرات ثبت‌شده در سرور" />
      <div className="toolbar">
        <FilterTabs value={tab} onChange={(v) => { setTab(v); setPage(1); }} options={[["all", "همه"], ["created", "ثبت"], ["updated", "ویرایش"], ["deleted", "حذف"]]} />
      </div>
      <DataTable columns={columns} rows={items} empty={loading ? "در حال دریافت..." : error || "فعالیتی پیدا نشد."} footer={meta?.total != null ? `${tofa(meta.total)} رویداد` : null} />
      <Pager page={meta?.page || 1} lastPage={meta?.lastPage || 1} onChange={setPage} />
    </div>
  );
};

export default ActivityLog;
