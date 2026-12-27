import React, { useState } from "react";
import { Link } from "react-router-dom";
import { LuEye } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import SearchBox from "../component/ui/SearchBox";
import FilterTabs from "../component/ui/FilterTabs";
import Person from "../component/ui/Person";
import AddAction from "../component/ui/AddAction";
import Pager from "../component/ui/Pager";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import useApiList from "../hooks/useApiList";
import useDebounced from "../hooks/useDebounced";
import { api } from "../services/apiService";
import { INVOICE_STATUS, INVOICE_TYPES } from "../services/labels";
import { fmtDate, toFaDigits, tofa } from "../utils/format";

// فهرست فاکتورها از /admin/invoices با فیلتر وضعیت، نوع و جستجو سمت سرور
const InvoicesList = () => {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(query.trim());
  const { items, meta, loading, error, reload } = useApiList(api.invoices.list, { q, type, status: status === "all" ? "" : status, page, per_page: 20 });

  const columns = [
    { key: "number", header: "شماره", render: (r) => <strong dir="ltr">{toFaDigits(r.invoice_number)}</strong> },
    { key: "buyer", header: "خریدار", render: (r) => <Person name={r.buyer?.name || "—"} sub={INVOICE_TYPES[r.type] || r.type} /> },
    { key: "date", header: "تاریخ", render: (r) => fmtDate(r.issue_date?.slice(0, 10)) },
    { key: "total", header: "مبلغ", render: (r) => `${tofa(r.total_amount)} تومان` },
    { key: "paid", header: "پرداخت‌شده", render: (r) => `${tofa(r.paid_amount)} تومان` },
    { key: "status", header: "وضعیت", render: (r) => <Badge tone={INVOICE_STATUS[r.status]?.tone}>{INVOICE_STATUS[r.status]?.label || r.status}</Badge> },
    { key: "actions", header: "", className: "colactions", render: (r) => <Link to={`/dashboard/finance/${r.id}`} className="btnicon" title="مشاهده" aria-label={`مشاهده ${r.invoice_number}`}><LuEye /></Link> },
  ];

  return (
    <div className="modulepage">
      <PageHeader
        title="فاکتورها"
        subtitle="فاکتور فروش، نصب، تعمیر و پیش‌فاکتور بر اساس محصول"
        actions={<AddAction module="invoices" to="/dashboard/finance/new">ثبت فاکتور</AddAction>}
      />
      <div className="toolbar">
        <FilterTabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[["all", "همه"], ...["draft", "submitted", "awaiting_payment", "partially_paid", "paid", "rejected"].map((k) => [k, INVOICE_STATUS[k].label])]} />
        <span className="fieldbox toolbarselect">
          <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} aria-label="نوع فاکتور">
            <option value="">همه‌ی نوع‌ها</option>
            {Object.entries(INVOICE_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </span>
        <SearchBox value={query} onChange={(v) => { setQuery(v); setPage(1); }} placeholder="جستجوی شماره یا خریدار..." />
      </div>
      {error && (
        <div className="errorbanner" role="alert">
          <span>{error}</span>
          <button type="button" className="btnghost" onClick={reload}>تلاش دوباره</button>
        </div>
      )}
      <DataTable columns={columns} rows={items} empty={loading ? "در حال دریافت..." : "فاکتوری پیدا نشد."} footer={meta?.total != null ? `${tofa(meta.total)} فاکتور` : null} />
      <Pager page={meta?.page || 1} lastPage={meta?.lastPage || 1} onChange={setPage} />
    </div>
  );
};

export default InvoicesList;
