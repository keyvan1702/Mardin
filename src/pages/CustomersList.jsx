import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LuBan, LuCircleCheck, LuTrash2, LuPencil, LuChevronRight, LuChevronLeft } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import SearchBox from "../component/ui/SearchBox";
import FilterTabs from "../component/ui/FilterTabs";
import Person from "../component/ui/Person";
import AddAction from "../component/ui/AddAction";
import GeoFilter from "../component/ui/GeoFilter";
import PlaceCell from "../component/ui/PlaceCell";
import FormDialog from "../component/crud/FormDialog";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useApiList from "../hooks/useApiList";
import { api, apiErrorMessage } from "../services/apiService";
import { geo } from "../services/geo";
import { logActivity } from "../services/actions";
import { fmtDate, norm, toFaDigits, tofa } from "../utils/format";
import { normalizePhone } from "../component/Login";

const PER_PAGE = 20;
const STATUS = {
  active: { label: "فعال", tone: "success" },
  suspended: { label: "معلق", tone: "danger" },
};

/**
 * مدیریت مشتریان از /admin/customers (پروفایل مشتری با استان، شهر و آدرس).
 * تعلیق و حذف حساب روی خودِ کاربر (user.id) و با /admin/users انجام می‌شود.
 */
const CustomersList = () => {
  const toast = useToast();
  const { has } = usePermissions();
  const canCreate = has("customers.create");
  const canEdit = has("customers.update");
  const canSuspend = has("users.suspend");
  const canDelete = has("users.delete");

  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [place, setPlace] = useState({ province: "", city: "" });
  const [dialog, setDialog] = useState(null); // { type: create | edit | delete, customer? }

  // جستجو با کمی تأخیر تا برای هر حرف درخواست نرود
  useEffect(() => {
    const t = setTimeout(() => { setQ(norm(query.trim()) ? query.trim() : ""); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [query]);

  const { items: rows, meta, loading, error, reload } = useApiList(api.customers.list, {
    q,
    page,
    per_page: PER_PAGE,
    direction: "desc",
    sort: "created_at",
    status: status === "all" ? "" : status,
    province_id: place.province,
    city_id: place.city,
  });

  const act = async (fn, okMsg) => {
    try {
      await fn();
      toast.success(okMsg);
      reload();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const toggleSuspend = (c) => {
    const suspended = c.user.status === "suspended";
    return act(async () => {
      if (suspended) await api.users.activate(c.userId);
      else await api.users.suspend(c.userId);
      logActivity("update", suspended ? "فعال‌سازی مشتری" : "تعلیق مشتری", c.user.name);
    }, suspended ? "حساب فعال شد" : "حساب معلق شد و نشست‌هایش بسته شد");
  };

  const columns = [
    {
      key: "name", header: "مشتری",
      render: (c) => (
        <Link to={`/dashboard/users/${c.userId}`} className="personlink">
          <Person name={c.user.name || "بدون نام"} sub={toFaDigits(c.user.phone)} subLtr />
        </Link>
      ),
    },
    { key: "place", header: "استان / شهر", render: (c) => <PlaceCell provinceId={c.provinceId} cityId={c.cityId} province={c.province} city={c.city} /> },
    { key: "address", header: "آدرس", render: (c) => (c.address ? <span title={c.address}>{c.address.length > 40 ? `${c.address.slice(0, 40)}…` : c.address}</span> : <span className="muted">—</span>) },
    { key: "status", header: "وضعیت", render: (c) => <Badge tone={STATUS[c.user.status]?.tone || "slate"}>{STATUS[c.user.status]?.label || c.user.status}</Badge> },
    { key: "createdAt", header: "تاریخ ثبت", render: (c) => (c.createdAt ? fmtDate(c.createdAt) : <span className="muted">—</span>) },
    {
      key: "actions", header: "", className: "colactions",
      render: (c) => (
        <div className="table-actions">
          {canEdit && <button type="button" className="btnicon" title="ویرایش" aria-label={`ویرایش ${c.user.name}`} onClick={() => setDialog({ type: "edit", customer: c })}><LuPencil /></button>}
          {canSuspend && (
            <button type="button" className="btnicon" title={c.user.status === "suspended" ? "فعال‌سازی" : "تعلیق"} aria-label={`${c.user.status === "suspended" ? "فعال‌سازی" : "تعلیق"} ${c.user.name}`} onClick={() => toggleSuspend(c)}>
              {c.user.status === "suspended" ? <LuCircleCheck /> : <LuBan />}
            </button>
          )}
          {canDelete && <button type="button" className="btnicon btnicon-danger" title="حذف" aria-label={`حذف ${c.user.name}`} onClick={() => setDialog({ type: "delete", customer: c })}><LuTrash2 /></button>}
        </div>
      ),
    },
  ];

  // ساخت: استان، شهر و آدرس اجباری‌اند (شهر وابسته به استان انتخاب‌شده)
  const createFields = (v) => [
    { key: "name", label: "نام و نام خانوادگی", type: "text", required: true, span: 2 },
    { key: "phone", label: "شماره موبایل", type: "tel", required: true, strictPhone: true, hint: "با همین شماره و کد پیامکی وارد می‌شود" },
    { key: "email", label: "ایمیل (اختیاری)", type: "email" },
    { key: "province_id", label: "استان", type: "select", required: true, options: geo.provinces() },
    { key: "city_id", label: "شهر", type: "select", required: true, dependsOn: "province_id", options: geo.cities(v.province_id), placeholder: v.province_id ? "انتخاب کنید" : "ابتدا استان را انتخاب کنید", readOnly: !v.province_id },
    { key: "address", label: "آدرس", type: "textarea", required: true, span: 2, maxLen: 500 },
  ];
  // ویرایش: API فقط نام، ایمیل، موبایل و آدرس را می‌پذیرد
  const editFields = [
    { key: "name", label: "نام و نام خانوادگی", type: "text", required: true, span: 2 },
    { key: "phone", label: "شماره موبایل", type: "tel", required: true, strictPhone: true },
    { key: "email", label: "ایمیل (اختیاری)", type: "email" },
    { key: "address", label: "آدرس", type: "textarea", span: 2, maxLen: 500 },
  ];

  const lastPage = meta?.lastPage || 1;
  const total = meta?.total;

  return (
    <div className="modulepage">
      <PageHeader
        title="مدیریت مشتریان"
        subtitle="مشتریان ثبت‌شده در پلتفرم، موقعیت و وضعیت حساب آن‌ها"
        actions={canCreate ? <AddAction onClick={() => setDialog({ type: "create" })}>افزودن مشتری</AddAction> : null}
      />

      <div className="toolbar">
        <FilterTabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[["all", "همه"], ["active", "فعال"], ["suspended", "معلق"]]} />
        <GeoFilter province={place.province} city={place.city} onChange={(p) => { setPlace(p); setPage(1); }} />
        <SearchBox value={query} onChange={setQuery} placeholder="جستجوی نام، موبایل یا ایمیل..." />
      </div>

      {error && (
        <div className="errorbanner" role="alert">
          <span>{error}</span>
          <button type="button" className="btnghost" onClick={reload}>تلاش دوباره</button>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={rows}
        empty={loading ? "در حال بارگذاری..." : "مشتری‌ای پیدا نشد."}
        footer={loading ? "در حال دریافت اطلاعات..." : total != null ? `${tofa(total)} مشتری` : `${tofa(rows.length)} مشتری`}
      />

      {lastPage > 1 && (
        <nav className="pager" aria-label="صفحه‌بندی">
          <button type="button" className="btnicon" onClick={() => setPage((p) => p - 1)} disabled={page <= 1} aria-label="صفحه‌ی قبل"><LuChevronRight /></button>
          <span>صفحه‌ی {tofa(page)} از {tofa(lastPage)}</span>
          <button type="button" className="btnicon" onClick={() => setPage((p) => p + 1)} disabled={page >= lastPage} aria-label="صفحه‌ی بعد"><LuChevronLeft /></button>
        </nav>
      )}

      {dialog?.type === "create" && (
        <FormDialog
          title="افزودن مشتری"
          fields={createFields}
          row={{}}
          size="md"
          onSubmit={async (v) => {
            await api.customers.create({
              name: v.name,
              phone: normalizePhone(v.phone),
              email: v.email || null,
              address: v.address,
              province_id: Number(v.province_id),
              city_id: Number(v.city_id),
            });
            logActivity("create", "ثبت مشتری", v.name);
            toast.success("مشتری اضافه شد");
            setDialog(null);
            setPage(1);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "edit" && (
        <FormDialog
          title={`ویرایش ${dialog.customer.user.name}`}
          fields={editFields}
          row={{ name: dialog.customer.user.name, phone: dialog.customer.user.phone, email: dialog.customer.user.email, address: dialog.customer.address }}
          size="md"
          onSubmit={async (v) => {
            await api.customers.update(dialog.customer.id, { name: v.name, phone: normalizePhone(v.phone), email: v.email || null, address: v.address });
            logActivity("update", "ویرایش مشتری", v.name);
            toast.success("تغییرات ذخیره شد");
            setDialog(null);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          title="حذف مشتری"
          message={`حساب «${dialog.customer.user.name}» حذف و همه‌ی نشست‌هایش بسته شود؟ (مدیر کل می‌تواند بعداً بازیابی کند.)`}
          onConfirm={async () => {
            await api.users.destroy(dialog.customer.userId);
            logActivity("delete", "حذف مشتری", dialog.customer.user.name);
            toast.success("مشتری حذف شد");
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

export default CustomersList;
