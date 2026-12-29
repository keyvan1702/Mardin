import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LuArrowRight, LuBanknote, LuCheck, LuSend, LuX, LuQrCode } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import Panel from "../component/ui/Panel";
import InfoGrid from "../component/ui/InfoGrid";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import FormDialog from "../component/crud/FormDialog";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useApiItem from "../hooks/useApiItem";
import { api, PRODUCT_UNITS } from "../services/apiService";
import { INVOICE_STATUS, INVOICE_TYPES, ITEM_TYPES, PAYMENT_METHODS } from "../services/labels";
import { toInt } from "../utils/number";
import { paymentStore } from "../services/localIds";
import { fmtDate, fmtDateTime, toFaDigits, tofa } from "../utils/format";

const PAYMENT_STATUS = { pending: ["در انتظار", "gold"], success: ["موفق", "success"], failed: ["ناموفق", "danger"], refunded: ["برگشت‌خورده", "slate"], cancelled: ["لغوشده", "slate"] };
const PAYMENT_ACTIONS = {
  refund: { label: "برگشت وجه", done: "برگشت وجه ثبت شد" },
  cancel: { label: "لغو پرداخت", done: "پرداخت لغو شد" },
};

const ACTIONS = {
  submit: { label: "ارسال برای بررسی", done: "فاکتور ارسال شد" },
  approve: { label: "تأیید فاکتور", done: "فاکتور تأیید شد" },
  reject: { label: "رد فاکتور", done: "فاکتور رد شد" },
};

// جزئیات فاکتور و گردش کار: پیش‌نویس ← بررسی ← تأیید ← پرداخت ← پرونده نصب
const InvoiceDetail = () => {
  const { id } = useParams();
  const toast = useToast();
  const { edit, has } = usePermissions();
  const { item: inv, loading, error, reload } = useApiItem(api.invoices.show, id);
  const [dialog, setDialog] = useState(null); // submit | approve | reject | pay

  const [payAction, setPayAction] = useState(null); // { action, payment }
  const [, setPayTick] = useState(0);

  // فاکتور فهرست پرداخت ندارد؛ پرداخت‌های ثبت‌شده در این مرورگر + آنچه سرور احتمالاً بفرستد
  const payments = [...(inv?.payments || [])];
  (paymentStore.get(id) || []).forEach((p) => { if (!payments.some((x) => x.id === p.id)) payments.push(p); });
  const savePayment = (p) => {
    if (!p?.id) return;
    const list = paymentStore.get(id) || [];
    paymentStore.set(id, [...list.filter((x) => x.id !== p.id), p]);
    setPayTick((t) => t + 1);
  };

  const back = <Link to="/dashboard/finance" className="btnsecondary"><LuArrowRight /> بازگشت</Link>;
  if (!inv) {
    return (
      <div className="modulepage">
        <PageHeader title={loading ? "در حال دریافت..." : "فاکتور پیدا نشد"} subtitle={error} actions={back} />
      </div>
    );
  }

  const status = INVOICE_STATUS[inv.status];
  const due = inv.total_amount - inv.paid_amount;
  const canUpdate = has("invoices.update");
  const canApprove = has("invoices.approve");
  const reviewing = ["submitted", "under_review"].includes(inv.status);
  const payable = ["approved", "awaiting_payment", "partially_paid"].includes(inv.status) && due > 0;
  const installable = edit("qr") && inv.type !== "proforma" && !["rejected", "cancelled"].includes(inv.status) && inv.items?.some((i) => i.product_id);

  return (
    <div className="modulepage">
      <PageHeader title={`فاکتور ${toFaDigits(inv.invoice_number)}`} subtitle={INVOICE_TYPES[inv.type]} actions={back} />

      <div className="detailactions">
        <Badge tone={status?.tone}>{status?.label || inv.status}</Badge>
        {inv.status === "draft" && canUpdate && <button type="button" className="btnprimary" onClick={() => setDialog("submit")}><LuSend /> ارسال برای بررسی</button>}
        {reviewing && canApprove && (
          <>
            <button type="button" className="btnprimary" onClick={() => setDialog("approve")}><LuCheck /> تأیید</button>
            <button type="button" className="btnsecondary" onClick={() => setDialog("reject")}><LuX /> رد</button>
          </>
        )}
        {payable && canApprove && <button type="button" className="btnprimary" onClick={() => setDialog("pay")}><LuBanknote /> ثبت پرداخت</button>}
        {installable && <Link to={`/dashboard/products/installations/new?invoice=${inv.id}`} className="btnsecondary"><LuQrCode /> ایجاد پرونده نصب و QR</Link>}
      </div>

      <Panel title="خریدار و مبالغ">
        <InfoGrid
          items={[
            ["خریدار", inv.buyer?.name],
            ["تلفن", inv.buyer?.phone ? toFaDigits(inv.buyer.phone) : null],
            ["کد ملی", inv.buyer?.national_id],
            ["کد پستی", inv.buyer?.postal_code],
            ["نشانی", inv.buyer?.address],
            ["تاریخ صدور", fmtDate(inv.issue_date?.slice(0, 10))],
            ["جمع اقلام", `${tofa(inv.subtotal)} تومان`],
            ["تخفیف", `${tofa(inv.discount_amount)} تومان`],
            ["هزینه‌های جانبی", `${tofa(inv.extra_costs_amount)} تومان`],
            ["مبلغ کل", `${tofa(inv.total_amount)} تومان`],
            ["پرداخت‌شده", `${tofa(inv.paid_amount)} تومان`],
            ["مانده", `${tofa(due)} تومان`],
            ["توضیحات", inv.note],
          ]}
        />
      </Panel>

      <DataTable
        rows={inv.items || []}
        columns={[
          { key: "name", header: "شرح", render: (r) => <span className="stackcell"><strong>{r.name}</strong><span className="stackcellsub">{ITEM_TYPES[r.item_type] || r.item_type}</span></span> },
          { key: "qty", header: "تعداد", render: (r) => `${tofa(r.quantity)} ${PRODUCT_UNITS[r.unit] || r.unit}` },
          { key: "price", header: "قیمت واحد", render: (r) => `${tofa(r.unit_price)} تومان` },
          { key: "total", header: "جمع", render: (r) => `${tofa(r.line_total)} تومان` },
          { key: "stock", header: "", render: (r) => r.is_backorder && <Badge tone="gold">کسری موجودی</Badge> },
        ]}
      />

      {payments.length > 0 && (
        <Panel title="پرداخت‌ها" hint="پرداخت‌های ثبت‌شده از همین مرورگر" className="panel-flush">
          <DataTable
            rows={payments}
            columns={[
              { key: "amount", header: "مبلغ", render: (p) => `${tofa(p.amount)} تومان` },
              { key: "method", header: "روش", render: (p) => PAYMENT_METHODS[p.method] || (p.method === "online" ? "آنلاین" : p.method) },
              { key: "ref", header: "مرجع", render: (p) => (p.reference_id ? toFaDigits(p.reference_id) : "—") },
              { key: "status", header: "وضعیت", render: (p) => <Badge tone={PAYMENT_STATUS[p.status]?.[1]}>{PAYMENT_STATUS[p.status]?.[0] || p.status}</Badge> },
              {
                key: "act", header: "", className: "colactions",
                render: (p) => canApprove && (
                  <div className="table-actions">
                    {p.status === "success" && <button type="button" className="btnsecondary btnxs" onClick={() => setPayAction({ action: "refund", payment: p })}>برگشت وجه</button>}
                    {p.status === "pending" && <button type="button" className="btnsecondary btnxs" onClick={() => setPayAction({ action: "cancel", payment: p })}>لغو</button>}
                  </div>
                ),
              },
            ]}
          />
        </Panel>
      )}

      {inv.status_history?.length > 0 && (
        <Panel title="تاریخچه‌ی وضعیت">
          <ol className="timeline">
            {inv.status_history.map((h) => (
              <li key={h.id}>
                <span className="timelinedot"><LuCheck /></span>
                <div><strong>{INVOICE_STATUS[h.to_status]?.label || h.to_status}</strong><span className="muted">{fmtDateTime(h.created_at)}{h.note ? ` • ${h.note}` : ""}</span></div>
              </li>
            ))}
          </ol>
        </Panel>
      )}

      {ACTIONS[dialog] && (
        <ConfirmDialog
          title={ACTIONS[dialog].label}
          message={`${ACTIONS[dialog].label}: ${inv.invoice_number}؟`}
          confirmLabel={ACTIONS[dialog].label}
          tone={dialog === "reject" ? "danger" : "primary"}
          onConfirm={async () => { await api.invoices.action(inv.id, dialog); toast.success(ACTIONS[dialog].done); reload(); }}
          onClose={() => setDialog(null)}
        />
      )}
      {payAction && (
        <ConfirmDialog
          title={PAYMENT_ACTIONS[payAction.action].label}
          message={`${PAYMENT_ACTIONS[payAction.action].label} به مبلغ ${tofa(payAction.payment.amount)} تومان؟`}
          confirmLabel={PAYMENT_ACTIONS[payAction.action].label}
          tone="danger"
          onConfirm={async () => {
            savePayment(await api.invoices.payment(payAction.payment.id, payAction.action));
            toast.success(PAYMENT_ACTIONS[payAction.action].done);
            reload();
          }}
          onClose={() => setPayAction(null)}
        />
      )}
      {dialog === "pay" && (
        <FormDialog
          title="ثبت پرداخت دستی"
          size="md"
          row={{ amount: due }}
          fields={[
            { key: "amount", label: "مبلغ", type: "money", required: true },
            { key: "method", label: "روش پرداخت", type: "select", required: true, default: "card_transfer", options: Object.entries(PAYMENT_METHODS).map(([value, label]) => ({ value, label })) },
            { key: "reference_id", label: "شماره پیگیری / مرجع", type: "text", maxLen: 100, dir: "ltr" },
            { key: "note", label: "توضیح", type: "textarea", span: 2 },
          ]}
          onSubmit={async (v) => {
            const amount = toInt(v.amount);
            if (!amount || amount > due) throw new Error("مبلغ باید بیشتر از صفر و حداکثر برابر مانده باشد.");
            savePayment(await api.invoices.pay(inv.id, { amount, method: v.method, reference_id: v.reference_id || null, note: v.note || null }));
            toast.success("پرداخت ثبت شد");
            setDialog(null);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

export default InvoiceDetail;
