import React, { useState } from "react";
import { Link } from "react-router-dom";
import { LuPlus } from "react-icons/lu";
import Modal from "./crud/Modal";
import SearchBox from "./ui/SearchBox";
import Badge from "./table/Badge";
import { useToast } from "./ToastContext";
import useInstallations from "../hooks/useInstallations";
import { api, apiErrorMessage } from "../services/apiService";
import { installDrafts, useInstallDrafts } from "../services/installDrafts";
import { fmtDate, norm } from "../utils/format";

// تخصیص پلن سرویس دوره‌ای: اول از پرونده‌های قبلی، وگرنه پرونده‌ی جدید
const AssignServiceDialog = ({ plan, onClose }) => {
  const toast = useToast();
  const { items, loading, error: loadError } = useInstallations();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const [assigned, setAssigned] = useState({});

  const q = norm(query.trim());
  const drafts = useInstallDrafts().filter((d) => !q || norm(`${d.customerName} ${d.products}`).includes(q));
  const rows = items.filter((x) => !q || [x.customer?.name, x.qr?.code, x.invoice_number, ...(x.items || []).map((i) => i.product_name)].some((v) => norm(v || "").includes(q)));

  const assign = async (x) => {
    setBusy(x.id);
    setError("");
    try {
      const res = await api.installations.update(x.id, { installation_warranty_plan_id: plan.id });
      // سروری که این فیلد را نمی‌شناسد بی‌صدا نادیده‌اش می‌گیرد؛ پس نتیجه بررسی می‌شود
      if (!res?.installation_warranty?.name && !res?.installation_warranty?.months) {
        throw new Error("سرور هنوز افزودن سرویس به پرونده‌ی ثبت‌شده را پشتیبانی نمی‌کند؛ تغییری اعمال نشد.");
      }
      setAssigned((s) => ({ ...s, [x.id]: res.installation_warranty.name || plan.name }));
      toast.success("سرویس دوره‌ای تخصیص یافت");
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal title={`تخصیص «${plan.name}» به پرونده نصب`} onClose={onClose} size="lg">
      <div className="modalform">
        <div className="toolbar"><SearchBox value={query} onChange={setQuery} placeholder="جستجوی مشتری، محصول، کد QR یا شماره فاکتور..." /></div>
        {(error || loadError) && <p className="formerror" role="alert">{error || loadError}</p>}
        {drafts.length > 0 && (
          <ul className="worklist picklist">
            {drafts.map((d) => (
              <li key={d.id}>
                <div className="worklisttext">
                  <strong>{d.customerName}</strong>
                  <span className="muted">{d.products} • بدون QR</span>
                </div>
                {d.serviceName && <Badge tone="success">{d.serviceName}</Badge>}
                {d.body.installation_warranty_plan_id !== plan.id && (
                  <button type="button" className="btnprimary btnxs" onClick={() => {
                    try {
                      installDrafts.patchBody(d.id, { installation_warranty_plan_id: plan.id }, { serviceName: plan.name });
                      toast.success("سرویس دوره‌ای تخصیص یافت");
                    } catch (e) { setError(apiErrorMessage(e)); }
                  }}>{d.serviceName ? "جایگزینی" : "تخصیص"}</button>
                )}
              </li>
            ))}
          </ul>
        )}
        {loading ? <p className="muted">در حال دریافت پرونده‌ها...</p> : rows.length === 0 ? (!drafts.length && <p className="muted">پرونده‌ای پیدا نشد.</p>) : (
          <ul className="worklist picklist">
            {rows.map((x) => {
              const current = assigned[x.id] || x.installation_warranty?.name;
              return (
                <li key={x.id}>
                  <div className="worklisttext">
                    <strong>{x.customer?.name || "—"}</strong>
                    <span className="muted">{(x.items || []).map((i) => i.product_name).join("، ")} • {fmtDate(x.installed_at?.slice(0, 10))} • <span dir="ltr">{x.qr?.code}</span></span>
                  </div>
                  {current ? <Badge tone="success">{current}</Badge> : (
                    <button type="button" className="btnprimary btnxs" disabled={busy !== null} onClick={() => assign(x)}>{busy === x.id ? "..." : "تخصیص"}</button>
                  )}
                  <Link to={`/dashboard/products/installations/${x.id}`} className="btnsecondary btnxs">پرونده</Link>
                </li>
              );
            })}
          </ul>
        )}
        <footer className="modalfoot">
          <button type="button" className="btnsecondary" onClick={onClose}>بستن</button>
          <Link to={`/dashboard/products/installations/new?service=${plan.id}`} className="btnprimary"><LuPlus /> پرونده‌ی مورد نظر نیست؛ ثبت پرونده‌ی جدید</Link>
        </footer>
      </div>
    </Modal>
  );
};

export default AssignServiceDialog;
