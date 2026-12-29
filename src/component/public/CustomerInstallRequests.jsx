import React, { useEffect, useState } from "react";
import { api, apiErrorMessage } from "../../services/apiService";
import { asArray } from "../../services/shape";
import { fmtDate } from "../../utils/format";

const STATUS = { pending: "در انتظار بررسی", approved: "تأیید شد", rejected: "رد شد" };

/** درخواست‌های نصب من از سرور. */
export default function CustomerInstallRequests() {
  const [state, setState] = useState({ items: [], loading: true, error: "" });
  useEffect(() => {
    api.customerArea.requests()
      .then((d) => setState({ items: asArray(d), loading: false, error: "" }))
      .catch((e) => setState({ items: [], loading: false, error: apiErrorMessage(e) }));
  }, []);
  if (state.loading) return <p className="p-hint">در حال دریافت درخواست‌های نصب...</p>;
  if (state.error) return <div className="p-alert p-alert-error" role="alert">{state.error}</div>;
  if (!state.items.length) return null;
  return (
    <section>
      <h3>درخواست‌های نصب</h3>
      <ul className="p-up-reqlist">
        {state.items.map((r) => (
          <li key={r.id} className="p-up-req">
            <div className="p-up-req-top">
              <span className="p-badge">{STATUS[r.status] || r.status || "ثبت شد"}</span>
              {r.preferred_date && <span className="p-up-date">تاریخ دلخواه: {fmtDate(r.preferred_date.slice(0, 10))}</span>}
            </div>
            <p>{r.address}</p>
            {r.description && <p className="p-hint" style={{ whiteSpace: "pre-line" }}>{r.description}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
