import React, { useState } from "react";
import { LuPencil, LuTrash2 } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import SearchBox from "../component/ui/SearchBox";
import FilterTabs from "../component/ui/FilterTabs";
import AddAction from "../component/ui/AddAction";
import Pager from "../component/ui/Pager";
import FormDialog from "../component/crud/FormDialog";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useApiList from "../hooks/useApiList";
import useDebounced from "../hooks/useDebounced";
import { api, WARRANTY_TYPES } from "../services/apiService";
import { logActivity } from "../services/actions";
import { tofa } from "../utils/format";

const PER_PAGE = 20;
const TYPE_OPTIONS = Object.entries(WARRANTY_TYPES).map(([value, label]) => ({ value, label }));

/**
 * پلن‌های گارانتی از /admin/warranty-plans.
 * نوع پلن بعد از ساخت قابل‌تغییر نیست؛ بازه‌ی چکاپ فقط برای «گارانتی نصب» است.
 */
const WarrantyPlans = () => {
  const toast = useToast();
  const { has } = usePermissions();
  const canCreate = has("warranties.create");
  const canEdit = has("warranties.update");
  const canDelete = has("warranties.delete");

  const [query, setQuery] = useState("");
  const search = useDebounced(query.trim());
  const [type, setType] = useState("all");
  const [activeTab, setActiveTab] = useState("all");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);

  const { items: rows, meta, loading, error, reload } = useApiList(api.warrantyPlans.list, {
    search, page, per_page: PER_PAGE,
    type: type === "all" ? "" : type,
    is_active: activeTab === "all" ? "" : activeTab === "active" ? 1 : 0,
  });
  const change = (fn) => (v) => { fn(v); setPage(1); };

  const columns = [
    { key: "name", header: "نام پلن", render: (w) => <strong>{w.name}</strong> },
    { key: "type", header: "نوع", render: (w) => <Badge tone={w.type === "installation" ? "info" : "gold"}>{WARRANTY_TYPES[w.type] || w.type}</Badge> },
    { key: "duration", header: "مدت", render: (w) => `${tofa(w.durationMonths)} ماه` },
    { key: "checkup", header: "چکاپ دوره‌ای", render: (w) => (w.checkupIntervalMonths ? `هر ${tofa(w.checkupIntervalMonths)} ماه` : <span className="muted">—</span>) },
    { key: "status", header: "وضعیت", render: (w) => <Badge tone={w.isActive ? "success" : "slate"}>{w.isActive ? "فعال" : "غیرفعال"}</Badge> },
    {
      key: "actions", header: "", className: "colactions",
      render: (w) => (
        <div className="table-actions">
          {canEdit && <button type="button" className="btnicon" title="ویرایش" aria-label={`ویرایش ${w.name}`} onClick={() => setDialog({ type: "edit", plan: w })}><LuPencil /></button>}
          {canDelete && <button type="button" className="btnicon btnicon-danger" title="حذف" aria-label={`حذف ${w.name}`} onClick={() => setDialog({ type: "delete", plan: w })}><LuTrash2 /></button>}
        </div>
      ),
    },
  ];

  // بازه‌ی چکاپ فقط وقتی نوع «نصب» است دیده می‌شود
  const fields = (editing) => (v) => [
    { key: "type", label: "نوع پلن", type: "select", required: true, options: TYPE_OPTIONS, readOnly: !!editing, hint: editing ? "نوع پلن بعد از ساخت تغییر نمی‌کند" : undefined },
    { key: "name", label: "نام پلن", type: "text", required: true, maxLen: 150 },
    { key: "duration_months", label: "مدت گارانتی (ماه)", type: "number", required: true, min: 1, hint: "۱ تا ۲۴۰ ماه" },
    ...(v.type === "installation"
      ? [{ key: "checkup_interval_months", label: "بازه‌ی چکاپ (ماه)", type: "tel", hint: "اختیاری؛ از ۱ تا مدت گارانتی" }]
      : []),
    { key: "terms", label: "شرایط پوشش", type: "textarea", span: 2 },
    { key: "exclusions", label: "موارد خارج از پوشش", type: "textarea", span: 2 },
    { key: "is_active", label: "فعال", type: "switch", default: true, span: 2 },
  ];

  const payload = (v, editing) => {
    const body = {
      name: v.name,
      duration_months: Number(v.duration_months),
      terms: v.terms || null,
      exclusions: v.exclusions || null,
      is_active: !!v.is_active,
    };
    if (!editing) body.type = v.type;
    if ((editing ? editing.type : v.type) === "installation") body.checkup_interval_months = v.checkup_interval_months ? Number(v.checkup_interval_months) : null;
    return body;
  };

  const done = (msg) => { toast.success(msg); setDialog(null); reload(); };

  return (
    <div className="modulepage">
      <PageHeader
        title="پلن‌های گارانتی"
        subtitle="تعریف پلن‌های گارانتی محصول و نصب برای اتصال به محصولات"
        actions={canCreate ? <AddAction onClick={() => setDialog({ type: "create" })}>پلن جدید</AddAction> : null}
      />

      <div className="toolbar">
        <FilterTabs value={type} onChange={change(setType)} options={[["all", "همه‌ی انواع"], ["product", "محصول"], ["installation", "نصب"]]} />
        <FilterTabs value={activeTab} onChange={change(setActiveTab)} options={[["all", "همه"], ["active", "فعال"], ["inactive", "غیرفعال"]]} />
        <SearchBox value={query} onChange={change(setQuery)} placeholder="جستجوی نام پلن..." />
      </div>

      {error && (
        <div className="errorbanner" role="alert">
          <span>{error}</span>
          <button type="button" className="btnghost" onClick={reload}>تلاش دوباره</button>
        </div>
      )}

      <DataTable columns={columns} rows={rows} empty={loading ? "در حال بارگذاری..." : "پلنی پیدا نشد."} footer={loading ? "در حال دریافت اطلاعات..." : `${tofa(meta?.total ?? rows.length)} پلن`} />
      <Pager page={page} lastPage={meta?.lastPage || 1} onChange={setPage} />

      {dialog?.type === "create" && (
        <FormDialog
          title="پلن گارانتی جدید"
          fields={fields(null)}
          row={{}}
          size="md"
          onSubmit={async (v) => {
            await api.warrantyPlans.create(payload(v, null));
            logActivity("create", "ثبت پلن گارانتی", v.name);
            setPage(1);
            done("پلن اضافه شد");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "edit" && (
        <FormDialog
          title="ویرایش پلن گارانتی"
          fields={fields(dialog.plan)}
          row={{ type: dialog.plan.type, name: dialog.plan.name, duration_months: dialog.plan.durationMonths, checkup_interval_months: dialog.plan.checkupIntervalMonths ?? "", terms: dialog.plan.terms, exclusions: dialog.plan.exclusions, is_active: dialog.plan.isActive }}
          size="md"
          onSubmit={async (v) => {
            await api.warrantyPlans.update(dialog.plan.id, payload(v, dialog.plan));
            logActivity("update", "ویرایش پلن گارانتی", v.name);
            done("تغییرات ذخیره شد");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          title="حذف پلن گارانتی"
          message={`پلن «${dialog.plan.name}» حذف شود؟ (پلنی که به محصول وصل است حذف نمی‌شود.)`}
          onConfirm={async () => {
            await api.warrantyPlans.destroy(dialog.plan.id);
            logActivity("delete", "حذف پلن گارانتی", dialog.plan.name);
            toast.success("پلن حذف شد");
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

export default WarrantyPlans;
