import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Send, CheckCircle2, AlertCircle, Phone, Clock, Search, ClipboardList, Zap, Copy, Check } from "lucide-react";
import Field from "../../component/public/Field";
import GeoSelect from "../../component/public/GeoSelect";
import { sendInstallRequest } from "../../services/installRequest";
import useSessionUser from "../../hooks/useSessionUser";
import { api, apiErrorMessage } from "../../services/apiService";
import { submitInquiry } from "../../services/publicApi";
import { normalizePhone } from "../../component/Login";
import { SERVICE_TYPES, SITE, PROCESS_STEPS, REQUEST_OPTIONS } from "../../data/siteContent";

export default function UserPanelRequest() {
  const [params] = useSearchParams();
  const me = useSessionUser();
  const [form, setForm] = useState({
    type: SERVICE_TYPES.some((t) => t.value === params.get("type")) ? params.get("type") : "install",
    name: me?.name || "",
    phone: me?.phone || "",
    address: "",
    code: params.get("code") || "",
    description: REQUEST_OPTIONS.find((x) => x.key === params.get("issue"))?.issue || "",
    urgent: params.get("urgent") === "1",
  });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ ref: "", error: "" });
  const [copied, setCopied] = useState(false);
  const [place, setPlace] = useState({ province: "", city: "", date: "" });
  const [sending, setSending] = useState(false);
  // درخواست نصبِ مشتری روی سرور ثبت می‌شود؛ بقیه‌ی انواع هنوز API ندارند
  const toServer = form.type === "install" && !!me?.roles?.includes("customer");

  // آدرس ذخیره‌شده در پروفایل، فرم را سریع‌تر پر می‌کند
  useEffect(() => {
    let alive = true;
    if (!me?.roles?.includes("customer")) return undefined;
    api.profile.customer.get().then((c) => {
      if (!alive) return;
      if (c?.address) setForm((f) => (f.address ? f : { ...f, address: c.address }));
      if (c?.provinceId) setPlace((p) => (p.province ? p : { ...p, province: String(c.provinceId), city: String(c.cityId || "") }));
    }).catch(() => {});
    return () => { alive = false; };
  }, [me?.roles]);

  const set = (k) => (e) => {
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((x) => ({ ...x, [k]: "" }));
  };

  const validate = () => {
    const er = {};
    if (!form.name.trim()) er.name = "نام را وارد کنید.";
    if (!/^09\d{9}$/.test(normalizePhone(form.phone))) er.phone = "شماره موبایل معتبر نیست.";
    if (form.address.trim().length < 8) er.address = "آدرس را کامل‌تر بنویسید.";
    if (toServer && !place.province) er.province = "استان را انتخاب کنید.";
    if (toServer && !place.city) er.city = "شهر را انتخاب کنید.";
    setErrors(er);
    return !Object.keys(er).length;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate() || sending) return;
    if (toServer) {
      setSending(true);
      try {
        await sendInstallRequest({ ...place, preferredDate: place.date, address: form.address, description: [form.description.trim(), form.urgent ? "فوری" : ""].filter(Boolean).join(" • ") });
        setState({ ref: "server", error: "" });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) { setState({ ref: "", error: apiErrorMessage(err) }); }
      finally { setSending(false); }
      return;
    }
    try {
      const row = submitInquiry("service", {
        ...form,
        phone: normalizePhone(form.phone),
        name: form.name.trim(),
        service: SERVICE_TYPES.find((t) => t.value === form.type)?.label,
        priority: form.urgent ? "urgent" : "normal",
        userId: me?.id || null,
      });
      setState({ ref: row.ref, error: "" });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) { setState({ ref: "", error: err.message }); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(state.ref); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ }
  };
  const again = () => { setState({ ref: "", error: "" }); setForm((f) => ({ ...f, description: "", urgent: false })); };

  if (state.ref === "server") {
    return (
      <div className="p-up-newreq">
        <section className="p-up-empty p-up-success">
          <span className="p-up-empty-ico p-up-ok"><CheckCircle2 size={36} /></span>
          <h2>درخواست نصب شما ثبت شد</h2>
          <p>وضعیت آن را در «درخواست‌های من» ببینید.</p>
          <div className="p-up-empty-actions">
            <Link to="/my/requests" className="p-btn p-btn-primary"><ClipboardList size={16} /> درخواست‌های من</Link>
          </div>
          <button type="button" className="p-link" onClick={again}>ثبت درخواست دیگر</button>
        </section>
      </div>
    );
  }

  if (state.ref) {
    return (
      <div className="p-up-newreq">
        <section className="p-up-empty p-up-success">
          <span className="p-up-empty-ico p-up-ok"><CheckCircle2 size={36} /></span>
          <h2>درخواست شما ثبت شد</h2>
          <p>کارشناسان ما در ساعات کاری با شماره‌ی <b dir="ltr">{form.phone}</b> تماس می‌گیرند.</p>
          <div className="p-up-code">
            <small>کد پیگیری</small>
            <b dir="ltr">{state.ref}</b>
            <button type="button" onClick={copy} aria-label="کپی کد پیگیری">{copied ? <Check size={16} /> : <Copy size={16} />}</button>
          </div>
          <div className="p-up-empty-actions">
            <Link to={`/my/track?code=${encodeURIComponent(state.ref)}`} className="p-btn p-btn-primary"><Search size={16} /> پیگیری این درخواست</Link>
            <Link to="/my/requests" className="p-btn p-btn-ghost"><ClipboardList size={16} /> درخواست‌های من</Link>
          </div>
          <button type="button" className="p-link" onClick={again}>ثبت درخواست دیگر</button>
        </section>
      </div>
    );
  }

  return (
    <div className="p-up-newreq">
      <header className="p-up-head">
        <div>
          <span className="p-eyebrow">ثبت درخواست</span>
          <h1 className="p-up-title">درخواست خدمات</h1>
          <p className="p-up-sub">مشاوره، نصب، تعمیر یا سرویس دوره‌ای؛ فرم را تکمیل کنید تا کارشناسان ماردین با شما هماهنگ کنند.</p>
        </div>
      </header>

      <div className="p-up-newreq-grid">
        <form className="p-up-sec" onSubmit={submit} noValidate>
          <div className="p-field">
            <span className="p-label" id="up-type-l">نوع خدمت</span>
            <div className="p-up-types" role="group" aria-labelledby="up-type-l">
              {SERVICE_TYPES.map((t) => (
                <button key={t.value} type="button" aria-pressed={form.type === t.value} onClick={() => setForm((f) => ({ ...f, type: t.value }))}>{t.label}</button>
              ))}
            </div>
          </div>

          <div className="p-form-row">
            <Field label="نام و نام خانوادگی" htmlFor="r-name" required error={errors.name}><input id="r-name" className="p-input" value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} /></Field>
            <Field label="شماره موبایل" htmlFor="r-phone" required error={errors.phone}><input id="r-phone" className="p-input" dir="ltr" inputMode="tel" value={form.phone} onChange={set("phone")} placeholder="09123456789" autoComplete="tel" aria-invalid={!!errors.phone} /></Field>
          </div>

          <Field label="آدرس" htmlFor="r-addr" required error={errors.address} hint="خیابان، کوچه، پلاک و واحد">
            <textarea id="r-addr" className="p-textarea" rows={2} value={form.address} onChange={set("address")} autoComplete="street-address" aria-invalid={!!errors.address} />
          </Field>

          {toServer && (
            <>
              <GeoSelect province={place.province} city={place.city} errors={errors}
                onProvince={(v) => setPlace((p) => ({ ...p, province: v }))} onCity={(v) => setPlace((p) => ({ ...p, city: v }))} />
              <Field label="تاریخ دلخواه (اختیاری)" htmlFor="r-date"><input id="r-date" type="date" className="p-input" value={place.date} onChange={(e) => setPlace((p) => ({ ...p, date: e.target.value }))} /></Field>
            </>
          )}

          {(form.type === "repair" || form.type === "service") && (
            <Field label="کد محصول (اختیاری)" htmlFor="r-code" hint="کد روی برچسب QR محصول؛ مسیر تکنسین را سریع‌تر می‌کند.">
              <input id="r-code" className="p-input" dir="ltr" value={form.code} onChange={set("code")} placeholder="MR-XXXX-XXXX" />
            </Field>
          )}

          <Field label="توضیحات" htmlFor="r-desc">
            <textarea id="r-desc" className="p-textarea" rows={3} value={form.description} onChange={set("description")} placeholder="ابعاد، مشکل یا هر توضیح دیگری که کمک می‌کند..." />
          </Field>

          <label className="p-up-urgent">
            <input type="checkbox" checked={form.urgent} onChange={set("urgent")} />
            <span className="p-up-urgent-ico"><Zap size={18} /></span>
            <span><b>درخواست فوری است</b><small>مثلاً کرکره باز مانده یا درب بسته نمی‌شود</small></span>
          </label>

          {state.error && <div className="p-alert p-alert-error" role="alert"><AlertCircle size={18} />{state.error}</div>}
          <button type="submit" disabled={sending} className="p-btn p-btn-primary p-btn-lg p-btn-block"><Send size={18} /> ثبت درخواست</button>
        </form>

        <aside className="p-up-stack">
          <div className="p-up-sec">
            <h3>بعد از ثبت چه می‌شود؟</h3>
            <ol className="p-up-next">{PROCESS_STEPS.slice(0, 3).map((s) => <li key={s.title}><b>{s.title}</b><span>{s.desc}</span></li>)}</ol>
          </div>
          <div className="p-up-sec">
            <div className="p-up-sec-head"><span className="p-up-stat-ico"><Phone size={20} /></span><h3>تماس فوری</h3></div>
            <a href={`tel:${SITE.phoneRaw}`} className="p-link" dir="ltr" style={{ justifySelf: "start" }}>{SITE.phone}</a>
            <p className="p-hint"><Clock size={13} /> {SITE.hours}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
