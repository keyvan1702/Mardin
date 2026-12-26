import React, { useEffect, useState } from "react";
import { api, apiErrorMessage } from "../../services/apiService";
import { toman } from "../../services/quote";

const STATUS = { awaiting_payment: "در انتظار پرداخت", partially_paid: "بخشی پرداخت شده", paid: "پرداخت شده", rejected: "رد شده", cancelled: "لغو شده" };

// شروع پرداخت و رفتن به درگاه
export async function goToGateway(invoiceId) {
  const { gateway } = await api.customerArea.pay(invoiceId, {});
  const url = gateway?.payment_url || gateway?.redirect_url || gateway?.url;
  if (!/^https?:\/\//.test(url || "")) throw new Error("آدرس درگاه پرداخت از سرور دریافت نشد.");
  window.location.assign(url);
}

/** فاکتورهای رسمی مشتری و پرداخت آنلاین (GET /customer/invoices ، POST .../payments). */
export default function CustomerInvoices() {
  const [state, setState] = useState({ items: [], loading: true, error: "" });
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    api.customerArea.invoices()
      .then((d) => setState({ items: Array.isArray(d) ? d : d?.data || [], loading: false, error: "" }))
      .catch((e) => setState({ items: [], loading: false, error: apiErrorMessage(e) }));
  }, []);

  const pay = async (inv) => {
    setBusy(inv.id);
    setState((s) => ({ ...s, error: "" }));
    try {
      await goToGateway(inv.id);
    } catch (e) {
      setState((s) => ({ ...s, error: apiErrorMessage(e) }));
      setBusy(null);
    }
  };

  return (
    <section className="q-bill">
      <strong>فاکتورها و پرداخت</strong>
      {state.error && <div className="q-error" role="alert">{state.error}</div>}
      {state.loading ? <p>در حال دریافت...</p> : !state.items.length && !state.error && <p>هنوز فاکتوری صادر نشده است. بعد از ثبت خرید و بررسی کارشناس، فاکتور اینجا برای پرداخت نمایش داده می‌شود.</p>}
      {state.items.map((inv) => {
        const due = (inv.total_amount || 0) - (inv.paid_amount || 0);
        const payable = ["awaiting_payment", "partially_paid"].includes(inv.status) && due > 0;
        return (
          <div key={inv.id} className="inv-card">
            <div className="inv-card-top"><strong>فاکتور {inv.invoice_number}</strong><b className={inv.status === "paid" ? "inv-pill done" : "inv-pill"}>{STATUS[inv.status] || inv.status}</b></div>
            <div className="inv-card-top"><span>مبلغ کل</span><b>{toman(inv.total_amount || 0)} تومان</b></div>
            <progress max={inv.total_amount || 1} value={inv.paid_amount || 0} aria-label="مبلغ پرداخت‌شده" />
            {payable && <button type="button" className="q-btn main" disabled={busy !== null} onClick={() => pay(inv)}>{busy === inv.id ? "در حال اتصال..." : `پرداخت ${toman(due)} تومان`}</button>}
          </div>
        );
      })}
    </section>
  );
}
