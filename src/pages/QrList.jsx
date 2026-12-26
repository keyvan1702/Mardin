import React, { useState } from "react";
import PageHeader from "../component/ui/PageHeader";
import SearchBox from "../component/ui/SearchBox";
import FilterTabs from "../component/ui/FilterTabs";
import AddAction from "../component/ui/AddAction";
import Pager from "../component/ui/Pager";
import QrPreview from "../component/ui/QrPreview";
import FormDialog from "../component/crud/FormDialog";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import { useToast } from "../component/ToastContext";
import useApiList from "../hooks/useApiList";
import useDebounced from "../hooks/useDebounced";
import { api, apiErrorMessage } from "../services/apiService";
import { fmtDate, tofa } from "../utils/format";

const STATUS = {
  unused: { label: "استفاده‌نشده", tone: "info" },
  assigned: { label: "تخصیص‌یافته", tone: "success" },
  deactivated: { label: "غیرفعال", tone: "slate" },
};
const fields = [
  { key: "count", label: "تعداد", type: "number", required: true, default: "1", min: 1 },
  { key: "batch_label", label: "برچسب دسته", type: "text" },
];

const QrList = () => {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const search = useDebounced(query);
  const { items, meta, loading, error, reload } = useApiList(api.qrCodes.list, { status: tab === "all" ? "" : tab, search, page, per_page: 20 });

  const toggle = async (r) => {
    const off = r.status === "deactivated";
    if (!off && !window.confirm(`کد ${r.code} غیرفعال شود؟`)) return;
    try {
      await api.qrCodes[off ? "reactivate" : "deactivate"](r.id);
      reload();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    }
  };

  const columns = [
    { key: "code", header: "کد", render: (r) => <div className="qrcell"><QrPreview code={r.code} size={44} inactive={r.status === "deactivated"} /><span dir="ltr">{r.code}</span></div> },
    { key: "batch_label", header: "دسته", render: (r) => r.batch_label || "—" },
    { key: "created_at", header: "تاریخ تولید", render: (r) => (r.created_at ? fmtDate(r.created_at) : "—") },
    { key: "status", header: "وضعیت", render: (r) => <Badge tone={STATUS[r.status]?.tone}>{STATUS[r.status]?.label || r.status}</Badge> },
    { key: "act", header: "", className: "colactions", render: (r) => <button type="button" className="btnsecondary btnxs" onClick={() => toggle(r)}>{r.status === "deactivated" ? "فعال‌سازی" : "غیرفعال‌سازی"}</button> },
  ];

  return (
    <div className="modulepage">
      <PageHeader title="QR کدها" subtitle="تولید و مدیریت کدها" actions={<AddAction module="qr" onClick={() => setCreating(true)}>تولید QR جدید</AddAction>} />
      <div className="toolbar">
        <FilterTabs value={tab} onChange={(v) => { setTab(v); setPage(1); }} options={[["all", "همه"], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])]} />
        <SearchBox value={query} onChange={(v) => { setQuery(v); setPage(1); }} placeholder="جستجوی کد..." />
      </div>
      <DataTable columns={columns} rows={items} empty={loading ? "در حال دریافت..." : error || "QRی پیدا نشد."} footer={meta?.total != null ? `${tofa(meta.total)} مورد` : null} />
      <Pager page={meta?.page || 1} lastPage={meta?.lastPage || 1} onChange={setPage} />
      {creating && (
        <FormDialog
          title="تولید QR جدید"
          fields={fields}
          row={null}
          submitLabel="تولید"
          onSubmit={async (v) => {
            const r = await api.qrCodes.generate({ count: Number(v.count), batch_label: v.batch_label || null });
            toast.success(`${tofa(r.codes.length)} کد تولید شد`);
            setCreating(false);
            reload();
          }}
          onClose={() => setCreating(false)}
        />
      )}
    </div>
  );
};

export default QrList;
