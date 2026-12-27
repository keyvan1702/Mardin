import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LuCheck, LuSkipForward } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import SearchBox from "../component/ui/SearchBox";
import FilterTabs from "../component/ui/FilterTabs";
import Person from "../component/ui/Person";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import FormDialog from "../component/crud/FormDialog";
import WarrantyPlans from "./WarrantyPlans";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useInstallations from "../hooks/useInstallations";
import { api } from "../services/apiService";
import { CHECKUP_STATUS } from "../services/labels";
import { fmtDate, norm, tofa } from "../utils/format";

// نوبت‌های سرویس همه‌ی پرونده‌های نصب
function Visits() {
  const toast = useToast();
  const { edit } = usePermissions();
  const { items, loading, error } = useInstallations();
  const [changed, setChanged] = useState({}); // نوبت‌هایی که همین الان ثبت شده‌اند
  const [tab, setTab] = useState("open");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(null); // { type: complete | skip, row }

  const all = useMemo(
    () => items
      .flatMap((x) => (x.checkups || []).map((c) => ({
        ...c, ...changed[c.id],
        installationId: x.id, customer: x.customer?.name || "—", technician: x.technician?.name || "—",
        products: (x.items || []).map((i) => i.product_name).join("، "), code: x.qr?.code || "",
      })))
      .sort((a, b) => a.due_date.localeCompare(b.due_date)),
    [items, changed],
  );
  const isOpen = (c) => ["scheduled", "missed"].includes(c.status);
  const match = { open: isOpen, done: (c) => c.status === "done", skipped: (c) => c.status === "skipped", all: () => true };
  const q = norm(query.trim());
  const rows = all.filter((c) => match[tab](c) && (!q || norm(c.customer).includes(q) || norm(c.products).includes(q) || norm(c.code).includes(q)));

  const columns = [
    { key: "due", header: "موعد سرویس", render: (r) => <strong>{fmtDate(r.due_date.slice(0, 10))}</strong> },
    { key: "customer", header: "مشتری و محصول", render: (r) => <Person name={r.customer} sub={r.products} /> },
    { key: "tech", header: "نصاب", render: (r) => r.technician },
    { key: "status", header: "وضعیت", render: (r) => <Badge tone={CHECKUP_STATUS[r.status]?.tone}>{CHECKUP_STATUS[r.status]?.label || r.status}</Badge> },
    {
      key: "act", header: "", className: "colactions",
      render: (r) => (
        <div className="table-actions">
          {edit("warranty") && isOpen(r) && (
            <>
              <button type="button" className="btnicon" title="انجام شد" aria-label="انجام شد" onClick={() => setDialog({ type: "complete", row: r })}><LuCheck /></button>
              <button type="button" className="btnicon" title="صرف‌نظر" aria-label="صرف‌نظر" onClick={() => setDialog({ type: "skip", row: r })}><LuSkipForward /></button>
            </>
          )}
          <Link to={`/dashboard/products/installations/${r.installationId}`} className="btnsecondary btnxs">پرونده</Link>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="toolbar">
        <FilterTabs value={tab} onChange={setTab} options={[["open", "پیش‌رو", all.filter(match.open).length], ["done", "انجام‌شده", all.filter(match.done).length], ["skipped", "صرف‌نظرشده", all.filter(match.skipped).length], ["all", "همه", all.length]]} />
        <SearchBox value={query} onChange={setQuery} placeholder="جستجوی مشتری، محصول یا کد QR..." />
      </div>
      {error && <div className="errorbanner" role="alert"><span>{error}</span></div>}
      <DataTable columns={columns} rows={rows} empty={loading ? "در حال دریافت..." : "نوبت سرویسی پیدا نشد."} footer={`${tofa(rows.length)} نوبت`} />
      {dialog && (
        <FormDialog
          title={dialog.type === "complete" ? "ثبت انجام سرویس" : "صرف‌نظر از سرویس"}
          size="md"
          row={null}
          submitLabel="ثبت"
          fields={[{ key: "notes", label: "توضیحات", type: "textarea", maxLen: 5000, span: 2 }]}
          onSubmit={async (v) => {
            const res = await api.installations.checkup(dialog.row.installationId, dialog.row.id, dialog.type, v.notes || null);
            setChanged((s) => ({ ...s, [dialog.row.id]: res }));
            toast.success("ثبت شد");
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

const PeriodicServices = () => {
  const [view, setView] = useState("visits");
  return (
    <div className="modulepage">
      <PageHeader title="سرویس دوره‌ای" subtitle="نوبت‌های سرویس پرونده‌های نصب و پلن‌های سرویس" />
      <FilterTabs value={view} onChange={setView} options={[["visits", "نوبت‌ها"], ["plans", "پلن‌ها"]]} />
      {view === "visits" ? <Visits /> : <WarrantyPlans kind="installation" embedded />}
    </div>
  );
};

export default PeriodicServices;
