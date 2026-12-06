import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { LuArrowRight, LuBan, LuCircleCheck, LuLogOut, LuTrash2, LuUndo2, LuShieldCheck } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import Panel from "../component/ui/Panel";
import InfoGrid from "../component/ui/InfoGrid";
import FilterTabs from "../component/ui/FilterTabs";
import Modal from "../component/crud/Modal";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import { api, apiErrorMessage } from "../services/apiService";
import { logActivity } from "../services/actions";
import { API_ROLE_LABELS } from "../utils/permissions";
import { fmtDateTime, toFaDigits, tofa } from "../utils/format";

const ALL_ROLES = ["super-admin", "admin", "operator", "accountant", "technician", "customer", "learner"];
// نقش نصاب و هنرجو فقط با تأیید درخواست همکاری داده می‌شود (خطای workforce_role_requires_approval)
const WORKFORCE_ROLES = ["technician", "learner"];
const METHODS = { password: "رمز عبور", otp: "کد پیامکی", reset: "بازیابی رمز", phone_change: "تغییر شماره", email_change: "تغییر ایمیل" };
const LOG_STATUS = { success: ["موفق", "success"], failed: ["ناموفق", "danger"], locked: ["قفل‌شده", "gold"], suspended: ["حساب معلق", "danger"] };

// انتخاب نقش‌ها (PUT /admin/users/{id}/roles همه‌ی نقش‌ها را جایگزین می‌کند)
function RolesDialog({ user, canGrantAdmin, onSave, onClose }) {
  const [sel, setSel] = useState(user.roles);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const toggle = (r) => setSel((s) => (s.includes(r) ? s.filter((x) => x !== r) : [...s, r]));

  const save = async () => {
    if (!sel.length) { setError("حداقل یک نقش لازم است."); return; }
    setBusy(true);
    try { await onSave(sel); } catch (err) { setError(apiErrorMessage(err)); setBusy(false); }
  };

  return (
    <Modal title={`نقش‌های ${user.name}`} onClose={onClose} size="sm">
      <div className="modalform">
        <ul className="checklist">
          {ALL_ROLES.map((r) => {
            const needsApproval = WORKFORCE_ROLES.includes(r) && !user.roles.includes(r); // افزودن ممنوع؛ حذف مجاز
            const locked = needsApproval || (!canGrantAdmin && ["admin", "super-admin"].includes(r));
            return (
              <li key={r}>
                <label className={locked ? "checkitem checkitem-off" : "checkitem"}>
                  <input type="checkbox" checked={sel.includes(r)} onChange={() => toggle(r)} disabled={locked} />
                  <span>{API_ROLE_LABELS[r]}</span>
                  {needsApproval ? <em>فقط با تأیید درخواست</em> : locked && <em>فقط مدیر کل</em>}
                </label>
              </li>
            );
          })}
        </ul>
        {error && <p className="formerror" role="alert">{error}</p>}
        <footer className="modalfoot">
          <button type="button" className="btnsecondary" onClick={onClose}>انصراف</button>
          <button type="button" className="btnprimary" onClick={save} disabled={busy}>{busy ? "لطفاً صبر کنید..." : "ذخیره‌ی نقش‌ها"}</button>
        </footer>
      </div>
    </Modal>
  );
}

// پرونده‌ی یک کاربر: اطلاعات، نقش‌ها، عملیات حساب و لاگ ورودها
const UserDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { has, isSuperAdmin } = usePermissions();

  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null); // roles | delete | force | revoke
  const [logs, setLogs] = useState({ items: [], meta: null, loading: true, error: "" });
  const [method, setMethod] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    setError("");
    return api.users.show(id).then(setUser).catch((e) => setError(apiErrorMessage(e)));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    let alive = true;
    setLogs((l) => ({ ...l, loading: true, error: "" }));
    api.users
      .loginLogs(id, { per_page: 10, page, method: method === "all" ? "" : method, status: status === "all" ? "" : status })
      .then((r) => alive && setLogs({ ...r, loading: false, error: "" }))
      .catch((e) => alive && setLogs((l) => ({ ...l, loading: false, error: apiErrorMessage(e) })));
    return () => { alive = false; };
  }, [id, method, status, page]);

  if (error) {
    return (
      <div className="modulepage">
        <PageHeader title="کاربر پیدا نشد" subtitle={error} />
        <button type="button" className="btnsecondary" onClick={() => navigate(-1)}><LuArrowRight /> بازگشت</button>
      </div>
    );
  }
  if (!user) return <div className="modulepage"><PageHeader title="در حال بارگذاری..." /></div>;

  const trashed = !!user.deletedAt;
  const run = async (fn, msg, log) => {
    try { await fn(); toast.success(msg); if (log) logActivity(log[0], log[1], user.name); await load(); } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  return (
    <div className="modulepage">
      <PageHeader
        title={user.name || "بدون نام"}
        subtitle={`${user.roles.map((r) => API_ROLE_LABELS[r] || r).join("، ")} • ${toFaDigits(user.phone)}`}
        actions={
          <>
            <Badge tone={trashed ? "danger" : user.status === "active" ? "success" : "danger"}>{trashed ? "حذف‌شده" : user.status === "active" ? "فعال" : "معلق"}</Badge>
            <button type="button" className="btnsecondary" onClick={() => navigate(-1)}><LuArrowRight /> بازگشت</button>
          </>
        }
      />

      <div className="twocol">
        <Panel title="اطلاعات حساب">
          <InfoGrid
            items={[
              ["شماره موبایل", <span dir="ltr" key="p">{toFaDigits(user.phone) || "—"}</span>],
              ["تأیید موبایل", user.phoneVerified ? "تأییدشده" : "تأییدنشده"],
              ["ایمیل", user.email || null],
              ["نشست‌های فعال", tofa(user.tokensCount)],
              ["آخرین ورود", user.lastLoginAt ? fmtDateTime(user.lastLoginAt) : "هرگز"],
              ["آی‌پی آخرین ورود", user.lastLoginIp ? <span dir="ltr" key="ip">{user.lastLoginIp}</span> : null],
              ["تاریخ عضویت", fmtDateTime(user.createdAt)],
            ]}
          />
        </Panel>

        <Panel
          title="نقش‌ها و عملیات"
          actions={has("users.assign-roles") && !trashed && <button type="button" className="btnsecondary btnxs" onClick={() => setDialog("roles")}><LuShieldCheck /> ویرایش نقش‌ها</button>}
        >
          <p className="rolechips">
            {user.roles.map((r) => <Badge key={r} tone={r === "super-admin" ? "gold" : ["admin", "operator", "accountant"].includes(r) ? "info" : "slate"}>{API_ROLE_LABELS[r] || r}</Badge>)}
          </p>
          <div className="detailactions">
            {!trashed && has("users.suspend") && (user.status === "suspended" ? (
              <button type="button" className="btnsecondary btnxs" onClick={() => run(() => api.users.activate(user.id), "حساب فعال شد", ["update", "فعال‌سازی کاربر"])}><LuCircleCheck /> فعال‌سازی</button>
            ) : (
              <button type="button" className="btnsecondary btnxs" onClick={() => run(() => api.users.suspend(user.id), "حساب معلق شد", ["update", "تعلیق کاربر"])}><LuBan /> تعلیق حساب</button>
            ))}
            {!trashed && has("users.suspend") && <button type="button" className="btnsecondary btnxs" onClick={() => setDialog("revoke")}><LuLogOut /> بستن همه‌ی نشست‌ها</button>}
            {trashed && has("users.delete") && <button type="button" className="btnsecondary btnxs" onClick={() => run(() => api.users.restore(user.id), "کاربر بازیابی شد", ["update", "بازیابی کاربر"])}><LuUndo2 /> بازیابی</button>}
            {!trashed && has("users.delete") && <button type="button" className="btnsecondary btnxs" onClick={() => setDialog("delete")}><LuTrash2 /> حذف</button>}
            {isSuperAdmin && <button type="button" className="btndanger btnxs" onClick={() => setDialog("force")}><LuTrash2 /> حذف دائمی</button>}
          </div>
        </Panel>
      </div>

      <Panel title="لاگ ورودها" hint="تلاش‌های ورود این حساب" className="panel-flush">
        <div className="toolbar toolbar-inpanel">
          <FilterTabs value={method} onChange={(v) => { setMethod(v); setPage(1); }} options={[["all", "همه روش‌ها"], ["otp", "کد پیامکی"], ["password", "رمز"], ["phone_change", "تغییر شماره"]]} />
          <FilterTabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[["all", "همه"], ["success", "موفق"], ["failed", "ناموفق"], ["locked", "قفل‌شده"]]} />
        </div>
        {logs.error && <p className="formerror formerror-inline">{logs.error}</p>}
        <DataTable
          columns={[
            { key: "at", header: "زمان", render: (r) => fmtDateTime(r.created_at) },
            { key: "method", header: "روش", render: (r) => METHODS[r.method] || r.method },
            { key: "status", header: "نتیجه", render: (r) => <Badge tone={(LOG_STATUS[r.status] || ["", "slate"])[1]}>{(LOG_STATUS[r.status] || [r.status])[0]}</Badge> },
            { key: "ip", header: "آی‌پی", render: (r) => <span dir="ltr">{r.ip || "—"}</span> },
            { key: "ua", header: "دستگاه", render: (r) => <span className="cellclip">{r.user_agent || "—"}</span> },
          ]}
          rows={logs.items}
          empty={logs.loading ? "در حال بارگذاری..." : "لاگی ثبت نشده است."}
          footer={logs.meta?.total != null ? `${tofa(logs.meta.total)} رکورد` : null}
        />
        {(logs.meta?.lastPage || 1) > 1 && (
          <nav className="pager" aria-label="صفحه‌بندی لاگ‌ها">
            <button type="button" className="btnsecondary btnxs" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>قبلی</button>
            <span>{tofa(page)} از {tofa(logs.meta.lastPage)}</span>
            <button type="button" className="btnsecondary btnxs" disabled={page >= logs.meta.lastPage} onClick={() => setPage((p) => p + 1)}>بعدی</button>
          </nav>
        )}
      </Panel>

      {dialog === "roles" && (
        <RolesDialog
          user={user}
          canGrantAdmin={isSuperAdmin}
          onSave={async (roles) => { await api.users.syncRoles(user.id, roles); logActivity("update", "تغییر نقش کاربر", `${user.name} ← ${roles.join("، ")}`); toast.success("نقش‌ها ذخیره شد"); setDialog(null); await load(); }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "revoke" && (
        <ConfirmDialog title="بستن همه‌ی نشست‌ها" confirmLabel="بستن نشست‌ها" tone="primary" message={`همه‌ی دستگاه‌های ${user.name} از حساب خارج می‌شوند.`}
          onConfirm={async () => { await api.users.revokeTokens(user.id); logActivity("update", "بستن نشست‌های کاربر", user.name); toast.success("نشست‌ها بسته شد"); await load(); }} onClose={() => setDialog(null)} />
      )}
      {dialog === "delete" && (
        <ConfirmDialog title="حذف کاربر" message={`حساب «${user.name}» حذف شود؟ (قابل بازیابی است)`}
          onConfirm={async () => { await api.users.destroy(user.id); logActivity("delete", "حذف کاربر", user.name); toast.success("کاربر حذف شد"); navigate(-1); }} onClose={() => setDialog(null)} />
      )}
      {dialog === "force" && (
        <ConfirmDialog title="حذف دائمی" confirmLabel="حذف دائمی" message={`«${user.name}» برای همیشه از پایگاه داده پاک می‌شود و قابل بازیابی نیست.`}
          onConfirm={async () => { await api.users.forceDelete(user.id); logActivity("delete", "حذف دائمی کاربر", user.name); toast.success("کاربر برای همیشه حذف شد"); navigate(-1); }} onClose={() => setDialog(null)} />
      )}
    </div>
  );
};

export default UserDetail;
