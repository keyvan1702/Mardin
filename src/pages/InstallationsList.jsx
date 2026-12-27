import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageHeader from "../component/ui/PageHeader";
import SearchBox from "../component/ui/SearchBox";
import AddAction from "../component/ui/AddAction";
import Person from "../component/ui/Person";
import Pager from "../component/ui/Pager";
import QrPreview from "../component/ui/QrPreview";
import DataTable from "../component/table/DataTable";
import Panel from "../component/ui/Panel";
import Badge from "../component/table/Badge";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import AttachQrDialog from "../component/AttachQrDialog";
import usePermissions from "../hooks/usePermissions";
import { installDrafts, useInstallDrafts } from "../services/installDrafts";
import useApiList from "../hooks/useApiList";
import useDebounced from "../hooks/useDebounced";
import { api } from "../services/apiService";
import { fmtDate, tofa } from "../utils/format";

// پرونده‌های نصب: بالا پرونده‌های بدون QR، پایین پرونده‌های ثبت‌شده روی سرور
const InstallationsList = () => {
  const { edit } = usePermissions();
  const drafts = useInstallDrafts();
  const [dialog, setDialog] = useState(null); // { type: attach | delete, draft }
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get("search") || "");
  const [page, setPage] = useState(1);
  const search = useDebounced(query.trim());
  const { items, meta, loading, error, reload } = useApiList(api.installations.list, { search, page, per_page: 20 });

  const columns = [
    { key: "qr", header: "QR", render: (r) => <div className="qrcell"><QrPreview code={r.qr.code} url={r.qr.url} size={44} inactive={r.qr.status === "deactivated"} /><span dir="ltr">{r.qr.code}</span></div> },
    { key: "customer", header: "مشتری", render: (r) => <Person name={r.customer?.name || "—"} sub={(r.items || []).map((i) => i.product_name).join("، ")} /> },
    { key: "tech", header: "نصاب", render: (r) => r.technician?.name || "—" },
    { key: "city", header: "شهر", render: (r) => r.location?.city?.name || "—" },
    { key: "date", header: "تاریخ نصب", render: (r) => fmtDate(r.installed_at?.slice(0, 10)) },
    { key: "open", header: "", className: "colactions", render: (r) => <Link to={`/dashboard/products/installations/${r.id}`} className="btnsecondary btnxs">پرونده</Link> },
  ];

  return (
    <div className="modulepage">
      <PageHeader title="پرونده‌های نصب" subtitle="پرونده‌ی هر نصب همراه QR، گارانتی محصول و سرویس دوره‌ای" actions={<AddAction module="qr" to="/dashboard/products/installations/new">ثبت پرونده نصب</AddAction>} />
      {drafts.length > 0 && (
        <Panel title={`در انتظار اتصال QR (${tofa(drafts.length)})`} hint="این پرونده‌ها فقط در همین مرورگر ذخیره‌اند و بعد از اتصال QR روی سرور ثبت می‌شوند">
          <ul className="worklist">
            {drafts.map((d) => (
              <li key={d.id}>
                <div className="worklisttext">
                  <strong>{d.customerName}</strong>
                  <span className="muted">{d.products} • {fmtDate(d.body.installed_at)}</span>
                </div>
                {d.serviceName && <Badge tone="info">{d.serviceName}</Badge>}
                {edit("qr") && (
                  <>
                    <button type="button" className="btnprimary btnxs" onClick={() => setDialog({ type: "attach", draft: d })}>اتصال QR</button>
                    <button type="button" className="btnsecondary btnxs" onClick={() => setDialog({ type: "delete", draft: d })}>حذف</button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <div className="toolbar">
        <SearchBox value={query} onChange={(v) => { setQuery(v); setPage(1); }} placeholder="جستجوی کد QR یا شماره فاکتور..." />
      </div>
      {error && (
        <div className="errorbanner" role="alert">
          <span>{error}</span>
          <button type="button" className="btnghost" onClick={reload}>تلاش دوباره</button>
        </div>
      )}
      <DataTable columns={columns} rows={items} empty={loading ? "در حال دریافت..." : "پرونده‌ای پیدا نشد."} footer={meta?.total != null ? `${tofa(meta.total)} پرونده` : null} />
      <Pager page={meta?.page || 1} lastPage={meta?.lastPage || 1} onChange={setPage} />
      {dialog?.type === "attach" && <AttachQrDialog draft={dialog.draft} onClose={() => { setDialog(null); reload(); }} />}
      {dialog?.type === "delete" && (
        <ConfirmDialog title="حذف پرونده" message={`پرونده‌ی ${dialog.draft.customerName} حذف شود؟`} onConfirm={() => installDrafts.remove(dialog.draft.id)} onClose={() => setDialog(null)} />
      )}
    </div>
  );
};

export default InstallationsList;
