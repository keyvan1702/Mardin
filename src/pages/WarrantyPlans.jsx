import React, { useState } from "react";
import { LuPencil, LuTrash2 } from "react-icons/lu";
import AssignPlanDialog from "../component/AssignPlanDialog";
import AssignServiceDialog from "../component/AssignServiceDialog";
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
import { api } from "../services/apiService";
import { logActivity } from "../services/actions";
import { tofa } from "../utils/format";

const PER_PAGE = 20;

const KINDS = {
  product: { title: "پلن‌های گارانتی", subtitle: "پلن‌های گارانتی محصول برای اتصال به محصولات", one: "پلن گارانتی", duration: "مدت گارانتی (ماه)" },
  installation: { title: "پلن‌های سرویس دوره‌ای", subtitle: "مدت و فاصله‌ی سرویس‌هایی که روی پرونده‌ی نصب ثبت می‌شوند", one: "پلن سرویس", duration: "مدت سرویس (ماه)" },
};

/**
 * پلن‌ها از /admin/warranty-plans؛ kind: product = گارانتی محصول، installation = سرویس دوره‌ای.
 * embedded: داخل صفحه‌ی دیگر، بدون عنوان صفحه.
 */
const WarrantyPlans = ({ kind = "product", embedded = false }) => {
  const meta_ = KINDS[kind];
  const isService = kind === "installation";
  const toast = useToast();
  const { has, edit } = usePermissions();
  const canAssign = isService ? edit("qr") : has("products.update");
  const canCreate = has("warranties.create");
  const canEdit = has("warranties.update");
  const canDelete = has("warranties.delete");

  const [query, setQuery] = useState("");
  const search = useDebounced(query.trim());
  const [activeTab, setActiveTab] = useState("all");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);

  const { items: rows, meta, loading, error, reload } = useApiList(api.warrantyPlans.list, {
    search, page, per_page: PER_PAGE,
    type: kind,
    is_active: activeTab === "all" ? "" : activeTab === "active" ? 1 : 0,
  });
  const change = (fn) => (v) => { fn(v); setPage(1); };

  const columns = [
    { key: "name", header: "نام پلن", render: (w) => <strong>{w.name}</strong> },
    { key: "duration", header: "مدت", render: (w) => `${tofa(w.durationMonths)} ماه` },
    ...(isService ? [{ key: "checkup", header: "فاصله‌ی سرویس", render: (w) => (w.checkupIntervalMonths ? `هر ${tofa(w.checkupIntervalMonths)} ماه` : <span className="muted">—</span>) }] : []),
    { key: "status", header: "وضعیت", render: (w) => <Badge tone={w.isActive ? "success" : "slate"}>{w.isActive ? "فعال" : "غیرفعال"}</Badge> },
    {
      key: "actions", header: "", className: "colactions",
      render: (w) => (
        <div className="table-actions">
          {canAssign && w.isActive && (
            <button type="button" className="btnsecondary btnxs" onClick={() => setDialog({ type: "assign", plan: w })}>
              {isService ? "تخصیص به پرونده نصب" : "تخصیص به محصول"}
            </button>
          )}
          {canEdit && <button type="button" className="btnicon" title="ویرایش" aria-label={`ویرایش ${w.name}`} onClick={() => setDialog({ type: "edit", plan: w })}><LuPencil /></button>}
          {canDelete && <button type="button" className="btnicon btnicon-danger" title="حذف" aria-label={`حذف ${w.name}`} onClick={() => setDialog({ type: "delete", plan: w })}><LuTrash2 /></button>}
        </div>
      ),
    },
  ];

  const fields = [
    { key: "name", label: "نام پلن", type: "text", required: true, maxLen: 150 },
    { key: "duration_months", label: meta_.duration, type: "number", required: true, min: 1, hint: "۱ تا ۲۴۰ ماه" },
    ...(isService ? [{ key: "checkup_interval_months", label: "هر چند ماه یک سرویس", type: "number", required: true, min: 1, hint: "از ۱ تا مدت سرویس" }] : []),
    { key: "terms", label: "شرایط پوشش", type: "textarea", span: 2 },
    { key: "exclusions", label: "موارد خارج از پوشش", type: "textarea", span: 2 },
    { key: "is_active", label: "فعال", type: "switch", default: true, span: 2 },
  ];

  const payload = (v, editing) => {
    if (isService && Number(v.checkup_interval_months) > Number(v.duration_months)) throw new Error("فاصله‌ی سرویس نباید از مدت آن بیشتر باشد.");
    const body = {
      name: v.name,
      duration_months: Number(v.duration_months),
      terms: v.terms || null,
      exclusions: v.exclusions || null,
      is_active: !!v.is_active,
    };
    if (!editing) body.type = kind;
    if (isService) body.checkup_interval_months = Number(v.checkup_interval_months);
    return body;
  };

  const done = (msg) => { toast.success(msg); setDialog(null); reload(); };

  return (
    <div className="modulepage">
      {embedded ? (
        <div className="detailactions">{canCreate && <AddAction onClick={() => setDialog({ type: "create" })}>پلن سرویس جدید</AddAction>}</div>
      ) : (
        <PageHeader
          title={meta_.title}
          subtitle={meta_.subtitle}
          actions={canCreate ? <AddAction onClick={() => setDialog({ type: "create" })}>پلن جدید</AddAction> : null}
        />
      )}

      <div className="toolbar">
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
          title={`${meta_.one} جدید`}
          fields={fields}
          row={{}}
          size="md"
          onSubmit={async (v) => {
            await api.warrantyPlans.create(payload(v, null));
            logActivity("create", `ثبت ${meta_.one}`, v.name);
            setPage(1);
            done("پلن اضافه شد");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "edit" && (
        <FormDialog
          title={`ویرایش ${meta_.one}`}
          fields={fields}
          row={{ name: dialog.plan.name, duration_months: dialog.plan.durationMonths, checkup_interval_months: dialog.plan.checkupIntervalMonths ?? "", terms: dialog.plan.terms, exclusions: dialog.plan.exclusions, is_active: dialog.plan.isActive }}
          size="md"
          onSubmit={async (v) => {
            await api.warrantyPlans.update(dialog.plan.id, payload(v, dialog.plan));
            logActivity("update", `ویرایش ${meta_.one}`, v.name);
            done("تغییرات ذخیره شد");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "assign" && (isService
        ? <AssignServiceDialog plan={dialog.plan} onClose={() => setDialog(null)} />
        : <AssignPlanDialog plan={dialog.plan} onClose={() => setDialog(null)} />)}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          title={`حذف ${meta_.one}`}
          message={`پلن «${dialog.plan.name}» حذف شود؟ (پلنِ در حال استفاده حذف نمی‌شود.)`}
          onConfirm={async () => {
            await api.warrantyPlans.destroy(dialog.plan.id);
            logActivity("delete", `حذف ${meta_.one}`, dialog.plan.name);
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
