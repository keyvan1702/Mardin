import React, { useState } from "react";
import PageHeader from "../component/ui/PageHeader";
import Person from "../component/ui/Person";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import FormDialog from "../component/crud/FormDialog";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useApiList from "../hooks/useApiList";
import useInstallers from "../hooks/useInstallers";
import { api } from "../services/apiService";
import { fmtDate, tofa } from "../utils/format";
import { packageStore } from "../services/localIds";

const STATUS = {
  pending: { label: "در انتظار", tone: "gold" },
  approved: { label: "تأییدشده", tone: "success" },
  rejected: { label: "ردشده", tone: "danger" },
};

// ساختار پاسخ این فهرست در api.json تعریف نشده؛ نام‌های رایج فیلدها خوانده می‌شوند
const fetchRequests = () =>
  api.installationRequests.list().then((d) => ({ items: Array.isArray(d) ? d : d?.data || [], meta: null }));

const nameOf = (r) => r.customer?.name || r.customer?.user?.name || r.user?.name || r.customer_name || `درخواست ${r.id}`;

const packageOf = (r) => r.package?.id || r.installation_package?.id || r.installation_package_id || r.packages?.[0]?.id || packageStore.get(r.id);

const InstallationRequests = () => {
  const toast = useToast();
  const { edit } = usePermissions();
  const canEdit = edit("missions");
  const { items, loading, error, reload } = useApiList(fetchRequests, {});
  const { installers } = useInstallers();
  const [dialog, setDialog] = useState(null); // { type: approve | reject | package | mission, row }
  const done = (msg) => { toast.success(msg); setDialog(null); reload(); };

  const columns = [
    { key: "customer", header: "مشتری", render: (r) => <Person name={nameOf(r)} sub={r.description || ""} /> },
    { key: "address", header: "نشانی", render: (r) => r.address || "—" },
    { key: "date", header: "تاریخ درخواستی", render: (r) => (r.preferred_date ? fmtDate(r.preferred_date.slice(0, 10)) : "—") },
    { key: "status", header: "وضعیت", render: (r) => <Badge tone={STATUS[r.status]?.tone}>{STATUS[r.status]?.label || r.status || "—"}</Badge> },
    {
      key: "act", header: "", className: "colactions",
      render: (r) => canEdit && (
        <div className="table-actions">
          {(!r.status || r.status === "pending") && (
            <>
              <button type="button" className="btnsecondary btnxs" onClick={() => setDialog({ type: "approve", row: r })}>تأیید</button>
              <button type="button" className="btnsecondary btnxs" onClick={() => setDialog({ type: "reject", row: r })}>رد</button>
            </>
          )}
          {r.status === "approved" && !packageOf(r) && <button type="button" className="btnsecondary btnxs" onClick={() => setDialog({ type: "package", row: r })}>ساخت بسته‌ی نصب</button>}
          {packageOf(r) && <button type="button" className="btnsecondary btnxs" onClick={() => setDialog({ type: "mission", row: r })}>ساخت مأموریت</button>}
        </div>
      ),
    },
  ];

  return (
    <div className="modulepage">
      <PageHeader title="درخواست‌های نصب" subtitle="درخواست‌هایی که مشتریان ثبت کرده‌اند" />
      {error && (
        <div className="errorbanner" role="alert">
          <span>{error}</span>
          <button type="button" className="btnghost" onClick={reload}>تلاش دوباره</button>
        </div>
      )}
      <DataTable columns={columns} rows={items} empty={loading ? "در حال دریافت..." : "درخواستی نیست."} footer={`${tofa(items.length)} درخواست`} />

      {["approve", "reject"].includes(dialog?.type) && (
        <FormDialog
          title={dialog.type === "approve" ? "تأیید درخواست" : "رد درخواست"}
          size="md"
          row={null}
          submitLabel="ثبت"
          fields={[{ key: "note", label: "توضیح", type: "textarea", span: 2 }]}
          onSubmit={async (v) => {
            await api.installationRequests[dialog.type](dialog.row.id, v.note || null);
            done(dialog.type === "approve" ? "درخواست تأیید شد" : "درخواست رد شد");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "package" && (
        <FormDialog
          title="ساخت بسته‌ی نصب"
          size="md"
          row={{ title: `نصب ${nameOf(dialog.row)}`, install_address: dialog.row.address }}
          fields={[
            { key: "title", label: "عنوان", type: "text", required: true, maxLen: 255, span: 2 },
            { key: "install_address", label: "نشانی نصب", type: "textarea", required: true, span: 2 },
            { key: "technician_id", label: "نصاب", type: "select", options: installers.map((i) => ({ value: i.userId, label: i.name })) },
            { key: "scheduled_date", label: "تاریخ", type: "date" },
            { key: "scheduled_time", label: "ساعت", type: "time" },
          ]}
          onSubmit={async (v) => {
            const pkg = await api.installationRequests.createPackage(dialog.row.id, {
              title: v.title,
              install_address: v.install_address,
              technician_id: v.technician_id ? Number(v.technician_id) : null,
              scheduled_date: v.scheduled_date || null,
              scheduled_time: v.scheduled_time || null,
            });
            const pkgId = pkg?.package?.id || pkg?.installation_package?.id || pkg?.id;
            if (pkgId) packageStore.set(dialog.row.id, pkgId);
            done("بسته‌ی نصب ساخته شد");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "mission" && (
        <FormDialog
          title="ساخت مأموریت برای نصاب"
          size="md"
          row={{ title: `نصب ${nameOf(dialog.row)}`, address: dialog.row.address, priority: "normal" }}
          fields={[
            { key: "title", label: "عنوان", type: "text", required: true, maxLen: 255, span: 2 },
            { key: "address", label: "نشانی", type: "textarea", required: true, span: 2 },
            { key: "technician_id", label: "نصاب", type: "select", required: true, options: installers.map((i) => ({ value: i.userId, label: i.name })) },
            { key: "priority", label: "اولویت", type: "select", required: true, options: [{ value: "normal", label: "عادی" }, { value: "urgent", label: "فوری" }] },
            { key: "date", label: "تاریخ", type: "date" },
            { key: "time", label: "ساعت", type: "time" },
          ]}
          onSubmit={async (v) => {
            await api.installationRequests.createMission(packageOf(dialog.row), {
              technician_id: Number(v.technician_id),
              title: v.title,
              address: v.address,
              scheduled_at: v.date ? `${v.date}T${v.time || "09:00"}:00` : null,
              priority: v.priority,
            });
            done("مأموریت برای نصاب ثبت شد");
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

export default InstallationRequests;
