import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LuArrowRight, LuPencil, LuCheck, LuSkipForward, LuLock } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import Panel from "../component/ui/Panel";
import InfoGrid from "../component/ui/InfoGrid";
import QrCard from "../component/ui/QrCard";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import FormDialog from "../component/crud/FormDialog";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useApiItem from "../hooks/useApiItem";
import { api, PRODUCT_UNITS } from "../services/apiService";
import { CHECKUP_STATUS } from "../services/labels";
import { WARRANTY_STATUS, installationWarranty } from "../utils/warranty";
import { fmtDate, tofa } from "../utils/format";

const day = (v) => (v ? fmtDate(String(v).slice(0, 10)) : "—");

// پرونده‌ی نصب + QR اختصاصی آن
const InstallationDetail = () => {
  const { id } = useParams();
  const toast = useToast();
  const { edit } = usePermissions();
  const { item, loading, error, reload } = useApiItem(api.installations.show, id);
  const [dialog, setDialog] = useState(null); // { type: edit | complete | skip, checkup? }

  const back = <Link to="/dashboard/products/installations" className="btnsecondary"><LuArrowRight /> بازگشت</Link>;
  if (!item) {
    return (
      <div className="modulepage">
        <PageHeader title={loading ? "در حال دریافت..." : "پرونده پیدا نشد"} subtitle={error} actions={back} />
      </div>
    );
  }

  const canEdit = edit("qr");
  const st = WARRANTY_STATUS[installationWarranty(item).status];
  const iw = item.installation_warranty || {};

  return (
    <div className="modulepage">
      <PageHeader title={`پرونده نصب ${item.customer?.name || ""}`} subtitle={(item.items || []).map((i) => i.product_name).join("، ")} actions={back} />

      <div className="detailgrid">
        <QrCard code={item.qr.code} url={item.qr.url} status={item.qr.status} caption={item.customer?.name}>
          <p className="qrnote"><LuLock /> اطلاعات خصوصی فقط به مشتریِ واردشده نمایش داده می‌شود.</p>
        </QrCard>

        <div className="detailmain">
          <Panel title="مشخصات نصب" actions={canEdit && <button type="button" className="btnsecondary btnxs" onClick={() => setDialog({ type: "edit" })}><LuPencil /> ویرایش</button>}>
            <InfoGrid
              items={[
                ["مشتری", item.customer?.name],
                ["نصاب", item.technician?.name],
                ["تاریخ نصب", day(item.installed_at)],
                ["شماره فاکتور", item.invoice_number],
                ["استان / شهر", [item.location?.province?.name, item.location?.city?.name].filter(Boolean).join("، ") || null],
                ["نشانی", item.location?.address],
                ["یادداشت", item.notes],
              ]}
            />
          </Panel>

          <div className="detailactions"><strong>گارانتی محصول</strong><Badge tone={st.tone}>{st.label}</Badge></div>
          <DataTable
            rows={item.items || []}
            columns={[
              { key: "name", header: "محصول", render: (r) => r.product_name },
              { key: "qty", header: "تعداد", render: (r) => `${tofa(r.quantity)} ${PRODUCT_UNITS[r.unit] || r.unit}` },
              { key: "w", header: "گارانتی محصول", render: (r) => r.warranty?.name || "—" },
              { key: "end", header: "پایان گارانتی", render: (r) => day(r.warranty?.ends_at) },
              { key: "total", header: "مبلغ", render: (r) => `${tofa(r.line_total)} تومان` },
            ]}
            footer={item.totals && `کالا ${tofa(item.totals.items_total)} + گارانتی محصول ${tofa(item.totals.warranty_total)} = ${tofa(item.totals.grand_total)} تومان`}
          />

          <Panel title="سرویس دوره‌ای" hint={iw.name ? `${iw.name} • ${iw.checkup_interval_months ? `هر ${tofa(iw.checkup_interval_months)} ماه • ` : ""}تا ${day(iw.ends_at)}` : undefined}>
            {!item.checkups?.length ? (
              <p className="muted">این پرونده بدون سرویس دوره‌ای ثبت شده است. سرور فقط هنگام ثبت پرونده اجازه‌ی انتخاب پلن سرویس را می‌دهد.</p>
            ) : (
              <ul className="worklist">
                {item.checkups.map((c) => (
                  <li key={c.id}>
                    <div className="worklisttext">
                      <strong>{day(c.due_date)}</strong>
                      {c.notes && <span className="muted">{c.notes}</span>}
                    </div>
                    <Badge tone={CHECKUP_STATUS[c.status]?.tone}>{CHECKUP_STATUS[c.status]?.label || c.status}</Badge>
                    {canEdit && ["scheduled", "missed"].includes(c.status) && (
                      <div className="table-actions">
                        <button type="button" className="btnicon" title="انجام شد" aria-label="انجام شد" onClick={() => setDialog({ type: "complete", checkup: c })}><LuCheck /></button>
                        <button type="button" className="btnicon" title="صرف‌نظر" aria-label="صرف‌نظر" onClick={() => setDialog({ type: "skip", checkup: c })}><LuSkipForward /></button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {dialog?.type === "edit" && (
        <FormDialog
          title="ویرایش پرونده"
          size="md"
          row={{ address: item.location?.address, invoice_number: item.invoice_number, notes: item.notes }}
          fields={[
            { key: "address", label: "نشانی", type: "textarea", required: true, maxLen: 500, span: 2 },
            { key: "invoice_number", label: "شماره فاکتور", type: "text", maxLen: 60, dir: "ltr" },
            { key: "notes", label: "یادداشت", type: "textarea", maxLen: 5000, span: 2 },
          ]}
          onSubmit={async (v) => {
            await api.installations.update(item.id, { address: v.address, invoice_number: v.invoice_number || null, notes: v.notes || null });
            toast.success("تغییرات ذخیره شد");
            setDialog(null);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {["complete", "skip"].includes(dialog?.type) && (
        <FormDialog
          title={dialog.type === "complete" ? "ثبت انجام سرویس" : "صرف‌نظر از سرویس"}
          size="md"
          row={null}
          submitLabel="ثبت"
          fields={[{ key: "notes", label: "توضیحات", type: "textarea", maxLen: 5000, span: 2 }]}
          onSubmit={async (v) => {
            await api.installations.checkup(item.id, dialog.checkup.id, dialog.type, v.notes || null);
            toast.success("ثبت شد");
            setDialog(null);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

export default InstallationDetail;
