import React, { useCallback, useEffect, useState } from "react";
import { Wrench, CheckCircle2, AlertCircle } from "lucide-react";
import Field from "../../component/public/Field";
import { api, apiErrorMessage } from "../../services/apiService";
import { asArray } from "../../services/shape";
import { fmtDateTime, toLatinDigits } from "../../utils/format";

const STATUS = { pending: "در انتظار پاسخ", assigned: "در انتظار پاسخ", accepted: "پذیرفته‌شده", rejected: "ردشده", in_progress: "در حال انجام", started: "در حال انجام", completed: "انجام‌شده", cancelled: "لغوشده" };
// ساختار مأموریت در api.json نیست؛ وضعیت ناشناخته همه‌ی دکمه‌ها را نشان می‌دهد و سرور تصمیم می‌گیرد
const actionsFor = (s) => {
  if (["completed", "rejected", "cancelled"].includes(s)) return [];
  if (["pending", "assigned"].includes(s)) return ["accept", "reject"];
  if (s === "accepted") return ["start"];
  if (["in_progress", "started"].includes(s)) return ["complete", "part"];
  return ["accept", "reject", "start", "complete", "part"];
};
const LABELS = { accept: "پذیرش", reject: "رد", start: "شروع کار", complete: "پایان کار", part: "ثبت قطعه‌ی مصرفی" };

export default function UserPanelMissions() {
  const [state, setState] = useState({ items: [], loading: true, error: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [open, setOpen] = useState(null); // { id, action: reject | part }
  const [form, setForm] = useState({});
  const [products, setProducts] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.missions.list()
    .then((d) => setState({ items: asArray(d), loading: false, error: "" }))
    .catch((e) => setState({ items: [], loading: false, error: apiErrorMessage(e) })), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.catalogProducts({ per_page: 100 }).then((r) => setProducts(r.items)).catch(() => {}); }, []);

  const run = async (fn, ok) => {
    setBusy(true);
    setMsg({ type: "", text: "" });
    try {
      await fn();
      setMsg({ type: "ok", text: ok });
      setOpen(null);
      setForm({});
      await load();
    } catch (e) { setMsg({ type: "error", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };

  const click = (m, action) => {
    if (action === "reject" || action === "part") { setOpen({ id: m.id, action }); setForm({}); return; }
    run(() => api.missions.action(m.id, action), "ثبت شد.");
  };

  const submit = (e) => {
    e.preventDefault();
    if (open.action === "reject") {
      run(() => api.missions.action(open.id, "reject", { reason: (form.reason || "").trim() }), "مأموریت رد شد.");
      return;
    }
    const quantity = Number(toLatinDigits(form.quantity || ""));
    if (!form.product_id || !(quantity > 0)) { setMsg({ type: "error", text: "قطعه و تعداد را وارد کنید." }); return; }
    run(() => api.missions.addPart(open.id, { product_id: Number(form.product_id), quantity }), "قطعه ثبت شد.");
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="p-up-requests">
      <header className="p-up-head"><div><span className="p-eyebrow">پنل نصاب</span><h1 className="p-up-title">مأموریت‌های من</h1></div></header>
      {msg.text && <div className={`p-alert ${msg.type === "ok" ? "p-alert-ok" : "p-alert-error"}`} role="status">{msg.type === "ok" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}{msg.text}</div>}
      {state.error && <div className="p-alert p-alert-error" role="alert">{state.error}</div>}
      {state.loading ? <p className="p-hint">در حال دریافت...</p> : !state.items.length && !state.error && (
        <div className="p-up-empty"><span className="p-up-empty-ico"><Wrench size={34} /></span><h2>مأموریتی ندارید</h2></div>
      )}
      <ul className="p-up-reqlist">
        {state.items.map((m) => (
          <li key={m.id} className="p-up-req">
            <div className="p-up-req-top">
              <b>{m.title}</b>
              <span className="p-badge">{STATUS[m.status] || m.status}</span>
              {m.priority === "urgent" && <span className="p-badge p-badge-red">فوری</span>}
            </div>
            <p>{m.address}</p>
            {m.scheduled_at && <span className="p-hint">زمان: {fmtDateTime(m.scheduled_at)}</span>}
            <div className="p-up-sec-actions">
              {actionsFor(m.status).map((a) => <button key={a} type="button" disabled={busy} className="p-btn p-btn-ghost p-btn-sm" onClick={() => click(m, a)}>{LABELS[a]}</button>)}
            </div>
            {open?.id === m.id && (
              <form onSubmit={submit} className="p-up-stack">
                {open.action === "reject" ? (
                  <Field label="دلیل رد" htmlFor="m-reason"><textarea id="m-reason" className="p-textarea" rows={2} value={form.reason || ""} onChange={set("reason")} /></Field>
                ) : (
                  <div className="p-form-row">
                    <Field label="قطعه" htmlFor="m-product">
                      <select id="m-product" className="p-input" value={form.product_id || ""} onChange={set("product_id")}>
                        <option value="">انتخاب کنید</option>
                        {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </Field>
                    <Field label="تعداد" htmlFor="m-qty"><input id="m-qty" className="p-input" inputMode="decimal" value={form.quantity || ""} onChange={set("quantity")} /></Field>
                  </div>
                )}
                <div className="p-up-sec-actions">
                  <button type="submit" disabled={busy} className="p-btn p-btn-dark p-btn-sm">ثبت</button>
                  <button type="button" className="p-btn p-btn-ghost p-btn-sm" onClick={() => setOpen(null)}>انصراف</button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
