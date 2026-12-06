import React, { useState } from "react";
import { ShieldCheck, Wrench, CheckCircle2, Calculator, Send, AlertCircle } from "lucide-react";
import Field from "./Field";
import GeoSelect from "./GeoSelect";
import { submitInquiry } from "../../services/publicApi";
import { geo } from "../../services/geo";
import { normalizePhone } from "../Login";
import { toLatinDigits } from "../../utils/format";

const num = (v) => parseFloat(toLatinDigits(v).replace(",", ".")) || 0;
const toman = (n) => Math.round(n).toLocaleString("fa-IR");

const BLADES = { aluminum: ["آلومینیوم (استاندارد)", 1500000], steel: ["فولاد گالوانیزه (مقاوم)", 1800000], polycarbonate: ["پلی‌کربنات (شفاف)", 2500000] };
const RAILS = { galvanized: ["گالوانیزه (معمولی)", 400000], stainless: ["استیل ضدزنگ (لوکس)", 800000] };
const MOTORS = { side: ["ساید موتور (پرقدرت)", 4500000], central: ["سنترال موتور (بی‌صدا)", 6500000], tubular: ["توبولار (دربازشو)", 8000000] };

/**
 * ماشین‌حساب قیمت کرکره برقی (صفحه‌ی اصلی و /calculator).
 * پس از محاسبه، کاربر می‌تواند درخواست تماس کارشناس ثبت کند.
 */
export default function QuoteCalculator({ compact = false }) {
  const [v, setV] = useState({ width: "", height: "", blade: "aluminum", rail: "galvanized", motor: "side", remote: true, sensor: false });
  const [errors, setErrors] = useState({});
  const [calc, setCalc] = useState(null);
  const [contact, setContact] = useState({ name: "", phone: "", province: "", city: "" });
  const [sent, setSent] = useState("");
  const [sendError, setSendError] = useState("");
  const set = (k) => (e) => { setV((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value })); setCalc(null); setSent(""); };

  const submit = (e) => {
    e.preventDefault();
    const w = num(v.width), h = num(v.height), er = {};
    if (w <= 0 || w > 12) er.width = "عرض را بین ۰٫۱ تا ۱۲ متر وارد کنید.";
    if (h <= 0 || h > 8) er.height = "ارتفاع را بین ۰٫۱ تا ۸ متر وارد کنید.";
    setErrors(er);
    if (Object.keys(er).length) return;
    const area = Math.max(w * h, 3);
    const lines = [
      { label: `تیغه ${BLADES[v.blade][0]} — ${area.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} متر مربع`, value: area * BLADES[v.blade][1] },
      { label: `ریل ${RAILS[v.rail][0]} — ${(w + 0.4).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} متر`, value: (w + 0.4) * RAILS[v.rail][1] },
      { label: `موتور ${MOTORS[v.motor][0]}`, value: MOTORS[v.motor][1] },
    ];
    if (v.remote) lines.push({ label: "ریموت کنترل هوشمند", value: 350000 });
    if (v.sensor) lines.push({ label: "چشم محافظ (سنسور ایمنی)", value: 800000 });
    setCalc({ lines, total: lines.reduce((s, l) => s + l.value, 0), w, h });
  };

  const send = (e) => {
    e.preventDefault();
    setSendError("");
    try {
      const row = submitInquiry("quote", {
        name: contact.name, phone: normalizePhone(contact.phone),
        province: geo.provinceName(contact.province), city: geo.cityName(contact.province, contact.city),
        product: `کرکره ${BLADES[v.blade][0]}`, width: calc.w, height: calc.h, estimate: calc.total,
        extras: [MOTORS[v.motor][0], RAILS[v.rail][0], v.remote && "ریموت", v.sensor && "سنسور ایمنی"].filter(Boolean),
      });
      setSent(row.ref);
    } catch (err) { setSendError(err.message); }
  };

  return (
    <div className="p-calc">
      <aside className="p-calc-side">
        <h2>استعلام قیمت آنلاین</h2>
        <p style={{ lineHeight: 2 }}>ابعاد و مشخصات را وارد کنید تا برآورد اولیه‌ی هزینه را فوراً ببینید؛ قیمت قطعی بعد از بازدید اعلام می‌شود.</p>
        <ul className="p-checks">
          <li><ShieldCheck size={18} /> تضمین کیفیت و اصالت کالا</li>
          <li><Wrench size={18} /> شامل هزینه‌ی نصب و راه‌اندازی</li>
          <li><CheckCircle2 size={18} /> بازدید و اندازه‌گیری رایگان</li>
        </ul>
        <p className="p-hint" style={{ marginTop: "auto", color: "#8f969c" }}>حداقل متراژ محاسبه‌شده ۳ متر مربع است و قیمت‌ها بر اساس نرخ روز و تقریبی‌اند.</p>
      </aside>

      <div className="p-calc-main">
        <form className="p-form" onSubmit={submit} noValidate>
          <div className="p-step-title"><i>۱</i> ابعاد دهانه</div>
          <div className="p-form-row">
            <Field label="عرض (متر)" htmlFor="qc-w" required error={errors.width}><input id="qc-w" className="p-input" inputMode="decimal" dir="ltr" value={v.width} onChange={set("width")} placeholder="مثلاً ۳.۵" aria-invalid={!!errors.width} /></Field>
            <Field label="ارتفاع (متر)" htmlFor="qc-h" required error={errors.height}><input id="qc-h" className="p-input" inputMode="decimal" dir="ltr" value={v.height} onChange={set("height")} placeholder="مثلاً ۲.۸" aria-invalid={!!errors.height} /></Field>
          </div>
          <div className="p-step-title"><i>۲</i> جنس و تجهیزات</div>
          <div className="p-form-row">
            <Field label="جنس تیغه" htmlFor="qc-b"><select id="qc-b" className="p-select" value={v.blade} onChange={set("blade")}>{Object.entries(BLADES).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            <Field label="جنس ریل" htmlFor="qc-r"><select id="qc-r" className="p-select" value={v.rail} onChange={set("rail")}>{Object.entries(RAILS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          </div>
          <Field label="نوع موتور" htmlFor="qc-m"><select id="qc-m" className="p-select" value={v.motor} onChange={set("motor")}>{Object.entries(MOTORS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            <label className="p-check"><input type="checkbox" checked={v.remote} onChange={set("remote")} /> ریموت کنترل هوشمند</label>
            <label className="p-check"><input type="checkbox" checked={v.sensor} onChange={set("sensor")} /> چشم محافظ (سنسور ایمنی)</label>
          </div>
          <button type="submit" className="p-btn p-btn-primary p-btn-lg"><Calculator size={18} /> محاسبه‌ی برآورد</button>
        </form>

        {calc && (
          <div className="p-result" aria-live="polite">
            <small>برآورد تقریبی هزینه</small>
            <strong>{toman(calc.total)} تومان</strong>
            <div className="p-lines">{calc.lines.map((l) => <div key={l.label}><span>{l.label}</span><span>{toman(l.value)}</span></div>)}</div>
          </div>
        )}

        {calc && !sent && (
          <form className="p-form" onSubmit={send} noValidate style={{ marginTop: 28, paddingTop: 24, borderTop: "1px solid var(--p-line)" }}>
            <h3 style={{ fontSize: 17 }}>می‌خواهید کارشناس با شما تماس بگیرد؟</h3>
            <div className="p-form-row">
              <Field label="نام و نام خانوادگی" htmlFor="qc-name" required><input id="qc-name" className="p-input" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} autoComplete="name" /></Field>
              <Field label="شماره موبایل" htmlFor="qc-phone" required><input id="qc-phone" className="p-input" dir="ltr" inputMode="tel" value={contact.phone} onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))} placeholder="۰۹۱۲۳۴۵۶۷۸۹" autoComplete="tel" /></Field>
            </div>
            {!compact && <GeoSelect province={contact.province} city={contact.city} onProvince={(x) => setContact((c) => ({ ...c, province: x }))} onCity={(x) => setContact((c) => ({ ...c, city: x }))} required={false} />}
            {sendError && <div className="p-alert p-alert-error" role="alert"><AlertCircle size={18} />{sendError}</div>}
            <button type="submit" className="p-btn p-btn-dark"><Send size={16} /> ثبت درخواست تماس</button>
          </form>
        )}
        {sent && <div className="p-alert p-alert-ok" role="status" style={{ marginTop: 24 }}><CheckCircle2 size={18} /><span>درخواست شما با کد پیگیری <b dir="ltr">{sent}</b> ثبت شد؛ کارشناسان به‌زودی تماس می‌گیرند.</span></div>}
      </div>
    </div>
  );
}
