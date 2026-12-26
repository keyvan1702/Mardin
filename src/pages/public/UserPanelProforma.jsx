import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, ShieldOff, Printer, CreditCard, Check, ArrowLeft } from "lucide-react";
import CustomerInvoices, { goToGateway } from "../../component/public/CustomerInvoices";
import { loadAddresses } from "../../services/addresses";
import useSessionUser from "../../hooks/useSessionUser";
import { api, apiErrorMessage } from "../../services/apiService";
import { loadDrafts, saveDrafts, toman, INSTALL_NOTE, orderBody } from "../../services/quote";

import "../../assets/style/quote.css";

export default function UserPanelProforma() {
  const me = useSessionUser();
  const [drafts, setDrafts] = useState(() => loadDrafts(me?.id));
  const [addresses, setAddresses] = useState(() => loadAddresses(me?.id, null));
  const [selected, setSelected] = useState(null);
  const [checkout, setCheckout] = useState(null); // پیش‌فاکتوری که در مرحله‌ی آدرس است
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const place = addresses.find((a) => a.id === selected) || addresses[0];

  useEffect(() => {
    // 404 = هنوز آدرسی روی سرور نیست؛ در آن صورت فهرست مرورگر کافی است
    api.profile.customer.get().then((p) => setAddresses(loadAddresses(me?.id, p))).catch(() => {});
  }, [me?.id]);

  const finalize = async (d) => {
    if (!d.sent && !place) return setError("ابتدا در پروفایل خود آدرس ثبت کنید.");
    setBusy(true);
    setError("");
    let list = drafts;
    const update = (patch) => {
      list = list.map((x) => (x.id === d.id ? { ...x, ...patch } : x));
      setDrafts(list);
      saveDrafts(me.id, list);
    };
    try {
      if (!d.sent) {
        await api.customerArea.createRequest(orderBody(d, place));
        update({ sent: true });
      }
      let invoiceId = d.invoiceId; // تا با تلاش دوباره فاکتور تکراری ساخته نشود
      if (!invoiceId) {
        invoiceId = (await api.customerArea.createInvoice({ width: d.width, height: d.height, installer: d.installer, items: d.pick }))?.id;
        if (!invoiceId) throw new Error("شماره‌ی فاکتور از سرور دریافت نشد.");
        update({ invoiceId });
      }
      await goToGateway(invoiceId);
    } catch (e) {
      setError([404, 405].includes(e.status) ? "سفارش شما ثبت شده است. پرداخت آنلاین هنوز فعال نیست؛ پس از صدور فاکتور از همین صفحه پرداخت کنید." : apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-form">
      <h2>خرید و پرداخت</h2>
      {!drafts.length && <p>پیش‌فاکتوری ندارید. <Link className="p-link" to="/calculator">استعلام قیمت</Link></p>}
      {drafts.map((d) => (
        <div key={d.id} className="inv">
          <article className="inv-paper">
            <header className="inv-head">
              <div><strong>ماردین</strong><span>پیش‌فاکتور فروش</span></div>
              <b className="inv-pill">{d.sent ? "ارسال شده" : "آماده‌ی ثبت"}</b>
            </header>
            <dl className="inv-meta">
              {[["شماره", (d.id % 1000000).toLocaleString("fa-IR", { useGrouping: false })], ["تاریخ", new Date(d.id).toLocaleDateString("fa-IR")], ["ابعاد (متر)", `${d.width.toLocaleString("fa-IR")} × ${d.height.toLocaleString("fa-IR")}`], ["نصب", d.installer === "company" ? "ماردین" : "نصاب مشتری"]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <ol className="inv-lines">
              {d.lines.map((l, i) => (
                <li key={l.label}>
                  <i>{(i + 1).toLocaleString("fa-IR")}</i>
                  <div><strong>{l.label}</strong><span className={l.months ? "inv-w" : "inv-w off"}>{l.months ? <><ShieldCheck size={14} />{l.months.toLocaleString("fa-IR")} ماه گارانتی</> : <><ShieldOff size={14} />بدون گارانتی</>}</span></div>
                  <b>{toman(l.value)}</b>
                </li>
              ))}
            </ol>
            <div className="inv-total"><span>جمع کل ({d.lines.length.toLocaleString("fa-IR")} قلم)</span><b>{toman(d.total)} تومان</b></div>
            <p className="inv-note">{d.installer === "company" ? INSTALL_NOTE : "نصب با نصاب مشتری است و گارانتی غیرفعال است."} این برگه فاکتور رسمی نیست.</p>
          </article>
          <aside className="inv-pay">
            <ol className="inv-track">
              {[["ثبت استعلام", true], ["ارسال سفارش", d.sent], ["صدور فاکتور", !!d.invoiceId], ["پرداخت", false]].map(([name, ok]) => <li key={name} className={ok ? "ok" : ""}><i>{ok && <Check size={14} />}</i>{name}</li>)}
            </ol>
            <span>مبلغ قابل پرداخت</span>
            <div className="inv-sum">{toman(d.total)} <small>تومان</small></div>
            {error && <div className="q-error" role="alert">{error}</div>}
            {!d.sent && checkout !== d.id ? (
              <button type="button" className="q-btn main" onClick={() => { setError(""); setCheckout(d.id); }}>ادامه<ArrowLeft size={20} /></button>
            ) : (
              <>
                {!d.sent && (
                  <div className="inv-address">
                    <strong>آدرس محل</strong>
                    {!addresses.length && <p>هنوز آدرسی ثبت نکرده‌اید.</p>}
                    <div role="radiogroup" aria-label="انتخاب آدرس">
                      {addresses.map((a) => <label key={a.id} className="q-opt"><input type="radio" name="address" checked={place?.id === a.id} onChange={() => setSelected(a.id)} />{a.address}</label>)}
                    </div>
                    <Link className="q-btn ghost" to="/my/profile#addresses">+ ثبت آدرس جدید</Link>
                  </div>
                )}
                <button type="button" className="q-btn main" disabled={busy} onClick={() => finalize(d)}><CreditCard size={20} />{busy ? "لطفاً صبر کنید..." : "نهایی کردن و پرداخت"}</button>
              </>
            )}
            <button type="button" className="q-btn ghost" onClick={() => window.print()}><Printer size={18} />چاپ یا ذخیره‌ی PDF</button>
          </aside>
        </div>
      ))}
      <CustomerInvoices />
    </div>
  );
}
