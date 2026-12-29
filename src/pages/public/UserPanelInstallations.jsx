import React, { useEffect, useState } from "react";
import { ShieldCheck, Wrench, ArrowRight } from "lucide-react";
import { api, apiErrorMessage } from "../../services/apiService";
import { fmtDate } from "../../utils/format";

const WARRANTY = { active: "فعال", expiring: "رو به پایان", expired: "منقضی", none: "بدون گارانتی" };

/** نصب‌های من: GET /customer/installations و جزئیات هر کد. */
export default function UserPanelInstallations() {
  const [page, setPage] = useState(1);
  const [list, setList] = useState({ items: [], meta: null, loading: true, error: "" });
  const [detail, setDetail] = useState(null); // { loading, data, error }

  useEffect(() => {
    api.customerArea.installations({ page, per_page: 10 })
      .then((r) => setList({ ...r, loading: false, error: "" }))
      .catch((e) => setList({ items: [], meta: null, loading: false, error: apiErrorMessage(e) }));
  }, [page]);

  const open = (code) => {
    setDetail({ loading: true });
    api.customerArea.installation(code).then((data) => setDetail({ data })).catch((e) => setDetail({ error: apiErrorMessage(e) }));
  };

  if (detail) {
    const d = detail.data;
    const w = d?.installation_warranty;
    const rows = d && [
      ["کد", d.code], ["تاریخ نصب", fmtDate(d.installed_at?.slice(0, 10))], ["نصاب", d.technician?.name],
      ["نشانی", [d.location?.province, d.location?.city, d.location?.address].filter(Boolean).join("، ")],
      ["فاکتور", d.invoice_number], ["سرویس دوره‌ای", w?.name],
      ["پایان سرویس", w?.ends_at && fmtDate(w.ends_at.slice(0, 10))], ["شرایط", w?.terms], ["استثناها", w?.exclusions],
    ].filter(([, v]) => v);
    return (
      <div className="p-up-stack">
        <button type="button" className="p-link" onClick={() => setDetail(null)}><ArrowRight size={15} /> بازگشت</button>
        {detail.loading && <p className="p-hint">در حال دریافت...</p>}
        {detail.error && <div className="p-alert p-alert-error" role="alert">{detail.error}</div>}
        {d && (
          <section className="p-up-sec">
            <dl className="p-up-facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            {d.items?.length > 0 && (
              <>
                <h3><ShieldCheck size={18} /> محصولات</h3>
                <ul className="p-up-reqlist">
                  {d.items.map((it, i) => (
                    <li key={it.id || i} className="p-up-req">
                      <b>{it.name || it.product_name || it.product?.name}</b>
                      {it.warranty?.ends_at && <span className="p-hint">گارانتی تا {fmtDate(it.warranty.ends_at.slice(0, 10))}</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="p-up-requests">
      <header className="p-up-head"><div><span className="p-eyebrow">پرونده‌ها</span><h1 className="p-up-title">نصب‌های من</h1></div></header>
      {list.error && <div className="p-alert p-alert-error" role="alert">{list.error}</div>}
      {list.loading ? <p className="p-hint">در حال دریافت...</p> : !list.items.length && !list.error && (
        <div className="p-up-empty"><span className="p-up-empty-ico"><Wrench size={34} /></span><h2>هنوز نصبی ثبت نشده است</h2></div>
      )}
      <ul className="p-up-reqlist">
        {list.items.map((it) => (
          <li key={it.code} className="p-up-req">
            <div className="p-up-req-top">
              <b dir="ltr" className="p-up-ref">{it.code}</b>
              <span className="p-up-date">{fmtDate(it.installed_at?.slice(0, 10))}</span>
            </div>
            <p>{[it.location?.province, it.location?.city].filter(Boolean).join("، ")}{it.technician?.name ? ` • نصاب: ${it.technician.name}` : ""}</p>
            {it.installation_warranty?.status && <span className="p-badge">سرویس دوره‌ای: {WARRANTY[it.installation_warranty.status] || it.installation_warranty.status}</span>}
            <div className="p-up-req-foot"><span /><button type="button" className="p-btn p-btn-ghost p-btn-sm" onClick={() => open(it.code)}>جزئیات</button></div>
          </li>
        ))}
      </ul>
      {(list.meta?.lastPage || 1) > 1 && (
        <div className="p-up-sec-actions">
          <button type="button" className="p-btn p-btn-ghost p-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>قبلی</button>
          <button type="button" className="p-btn p-btn-ghost p-btn-sm" disabled={page >= list.meta.lastPage} onClick={() => setPage((p) => p + 1)}>بعدی</button>
        </div>
      )}
    </div>
  );
}
