import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LuBan, LuCircleCheck, LuTrash2, LuPencil, LuChevronRight, LuChevronLeft } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import SearchBox from "../component/ui/SearchBox";
import FilterTabs from "../component/ui/FilterTabs";
import Person from "../component/ui/Person";
import AddAction from "../component/ui/AddAction";
import FormDialog from "../component/crud/FormDialog";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useUsers from "../hooks/useUsers";
import { api, apiErrorMessage } from "../services/apiService";
import { logActivity } from "../services/actions";
import { API_ROLE_LABELS } from "../utils/permissions";
import { fmtDateTime, norm, toFaDigits, tofa } from "../utils/format";
import { normalizePhone } from "../component/Login";

const PER_PAGE = 20;
const STATUS = {
  active: { label: "فعال", tone: "success" },
  suspended: { label: "معلق", tone: "danger" },
};

/**
 * فهرست کاربران یک گروه (مشتریان، نصابان، ادمین‌ها) از GET /admin/users
 * roles: [{ value, label }] — اگر بیشتر از یکی باشد به‌صورت تب نمایش داده می‌شود
 * extraColumns: ستون‌های اضافه (مثلاً آمار نصاب از روی درخواست‌ها)
 */
const UsersList = ({ title, subtitle, singular, addLabel, roles, extraColumns = [] }) => {
  const toast = useToast();
  const { has, isSuperAdmin } = usePermissions();
  const canCreate = has("users.create");
  const canEdit = has("users.update") || has("users.edit") || has("users.create");
  const canSuspend = has("users.suspend");
  const canDelete = has("users.delete");

  const [role, setRole] = useState(roles[0].value);
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [statusTab, setStatusTab] = useState("all");
  const [dialog, setDialog] = useState(null); // { type: create | edit | delete, user? }

  // جستجو با کمی تأخیر تا برای هر حرف درخواست نرود
  useEffect(() => {
    const t = setTimeout(() => { setQ(norm(query.trim()) ? query.trim() : ""); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [query]);

  const { users, meta, loading, error, reload } = useUsers({ role, q, page, per_page: PER_PAGE, direction: "desc" });
  const rows = useMemo(() => users.filter((u) => statusTab === "all" || u.status === statusTab), [users, statusTab]);

  const act = async (fn, okMsg) => {
    try {
      await fn();
      toast.success(okMsg);
      reload();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const toggleSuspend = (u) =>
    act(async () => {
      if (u.status === "suspended") await api.users.activate(u.id);
      else await api.users.suspend(u.id);
      logActivity("update", u.status === "suspended" ? "فعال‌سازی کاربر" : "تعلیق کاربر", u.name);
    }, u.status === "suspended" ? "حساب فعال شد" : "حساب معلق شد و نشست‌هایش بسته شد");

  const columns = [
    {
      key: "name", header: singular,
      render: (u) => (
        <Link to={`/dashboard/users/${u.id}`} className="personlink">
          <Person name={u.name || "بدون نام"} sub={toFaDigits(u.phone)} subLtr />
        </Link>
      ),
    },
    ...(roles.length > 1 ? [] : []),
    {
      key: "roles", header: "نقش",
      render: (u) => (
        <span className="rolechips">
          {u.roles.map((r) => <Badge key={r} tone={r === "super-admin" ? "gold" : ["admin", "operator", "accountant"].includes(r) ? "info" : "slate"}>{API_ROLE_LABELS[r] || r}</Badge>)}
        </span>
      ),
    },
    ...extraColumns,
    { key: "status", header: "وضعیت", render: (u) => <Badge tone={STATUS[u.status]?.tone || "slate"}>{STATUS[u.status]?.label || u.status}</Badge> },
    { key: "lastLoginAt", header: "آخرین ورود", render: (u) => (u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : <span className="muted">هرگز</span>) },
    {
      key: "actions", header: "", className: "colactions",
      render: (u) => (
        <div className="table-actions">
          {canEdit && <button type="button" className="btnicon" title="ویرایش" aria-label={`ویرایش ${u.name}`} onClick={() => setDialog({ type: "edit", user: u })}><LuPencil /></button>}
          {canSuspend && (
            <button type="button" className="btnicon" title={u.status === "suspended" ? "فعال‌سازی" : "تعلیق"} aria-label={`${u.status === "suspended" ? "فعال‌سازی" : "تعلیق"} ${u.name}`} onClick={() => toggleSuspend(u)}>
              {u.status === "suspended" ? <LuCircleCheck /> : <LuBan />}
            </button>
          )}
          {canDelete && <button type="button" className="btnicon btnicon-danger" title="حذف" aria-label={`حذف ${u.name}`} onClick={() => setDialog({ type: "delete", user: u })}><LuTrash2 /></button>}
        </div>
      ),
    },
  ];

  // نقش‌های قابل‌اعطا: ادمین‌ها را فقط مدیر کل می‌تواند بسازد
  const grantable = roles.filter((r) => isSuperAdmin || !["admin", "super-admin"].includes(r.value));
  const createFields = [
    { key: "name", label: "نام و نام خانوادگی", type: "text", required: true, span: 2 },
    { key: "phone", label: "شماره موبایل", type: "tel", required: true, hint: "با همین شماره و کد پیامکی وارد می‌شود" },
    ...(grantable.length > 1
      ? [{ key: "role", label: "نقش", type: "select", required: true, options: grantable, default: grantable[0].value }]
      : []),
  ];
  const editFields = [
    { key: "name", label: "نام و نام خانوادگی", type: "text", required: true, span: 2 },
    { key: "phone", label: "شماره موبایل", type: "tel", required: true },
  ];

  const lastPage = meta?.lastPage || 1;
  const total = meta?.total;

  return (
    <div className="modulepage">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={canCreate && grantable.length > 0 ? <AddAction onClick={() => setDialog({ type: "create" })}>{addLabel}</AddAction> : null}
      />

      <div className="toolbar">
        <FilterTabs
          value={statusTab}
          onChange={setStatusTab}
          options={[["all", "همه"], ["active", "فعال"], ["suspended", "معلق"]]}
        />
        {roles.length > 1 && (
          <FilterTabs value={role} onChange={(v) => { setRole(v); setPage(1); }} options={roles.map((r) => [r.value, r.label])} />
        )}
        <SearchBox value={query} onChange={setQuery} placeholder="جستجوی نام یا شماره موبایل..." />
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
        empty={loading ? "در حال بارگذاری..." : `${singular}ی پیدا نشد.`}
        footer={loading ? "در حال دریافت اطلاعات..." : total != null ? `${tofa(total)} ${singular}` : `${tofa(rows.length)} ${singular}`}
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
          title={addLabel}
          fields={createFields}
          row={{ role: grantable[0]?.value }}
          size="md"
          onSubmit={async (v) => {
            await api.users.create({ name: v.name, phone: normalizePhone(v.phone), role: v.role || grantable[0].value });
            logActivity("create", `ثبت ${singular}`, v.name);
            toast.success(`${singular} اضافه شد`);
            setDialog(null);
            setPage(1);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "edit" && (
        <FormDialog
          title={`ویرایش ${dialog.user.name}`}
          fields={editFields}
          row={dialog.user}
          size="md"
          onSubmit={async (v) => {
            await api.users.update(dialog.user.id, { name: v.name, phone: normalizePhone(v.phone) });
            logActivity("update", `ویرایش ${singular}`, v.name);
            toast.success("تغییرات ذخیره شد");
            setDialog(null);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          title={`حذف ${singular}`}
          message={`حساب «${dialog.user.name}» حذف و همه‌ی نشست‌هایش بسته شود؟ (مدیر کل می‌تواند بعداً بازیابی کند.)`}
          onConfirm={async () => {
            await api.users.destroy(dialog.user.id);
            logActivity("delete", `حذف ${singular}`, dialog.user.name);
            toast.success(`${singular} حذف شد`);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

export default UsersList;
