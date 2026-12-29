import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, RefreshCw, ShoppingBag, Minus, Plus } from "lucide-react";
import OtpModal from "./OtpModal";
import useSessionUser from "../../hooks/useSessionUser";
import { OPTIONS, EXTRAS, suggest, buildQuote, toman, INSTALL_NOTE, loadDrafts, saveDrafts } from "../../services/quote";
import { toLatinDigits } from "../../utils/format";

import "../../assets/style/quote.css";

const SLAT = { aluminum: "#c9ced2", steel: "#8d969d", polycarbonate: "#a9cfe0" };

// نمای زنده‌ی کرکره با نسبت واقعی عرض و ارتفاع
function Shutter({ w, h, blade }) {
  const W = w > 0 ? Math.min(w, 12) : 3, H = h > 0 ? Math.min(h, 8) : 2.5;
  const k = Math.min(250 / (W + 1.1), 190 / Math.max(H, 1.9)), sw = W * k, sh = H * k, x = 70 + (250 - sw) / 2, ground = 232, y = ground - sh;
  const n = Math.max(6, Math.round(H * 5)), p = 1.75 * k;
  return (
    <svg viewBox="0 0 340 270" role="img" aria-label={`کرکره ${W} در ${H} متر کنار یک فرد`}>
      <path d={`M0 ${ground}H340`} stroke="#FBCD0B" strokeWidth="2" />
      <rect x={x - 7} y={y - 16} width={sw + 14} height="16" rx="3" fill="#FBCD0B" />
      {Array.from({ length: n }, (_, i) => <rect key={i} x={x} y={y + (i * sh) / n} width={sw} height={sh / n - 1.2} fill={SLAT[blade] || SLAT.aluminum} opacity={blade === "polycarbonate" ? 0.7 : 1} />)}
      <path d={`M${x} ${y}v${sh}M${x + sw} ${y}v${sh}`} stroke="#777f86" strokeWidth="5" />
      <g fill="#8b949b" transform={`translate(${x - 34} ${ground - p}) scale(${p / 100})`}><circle cx="0" cy="9" r="9" /><path d="M-13 22h26l3 36h-7l-1 42h-7l-1-34l-1 34h-7l-1-42h-7z" /></g>
      <text x={x + sw / 2} y={ground + 22} fill="#fff" fontSize="14" textAnchor="middle">{W.toLocaleString("fa-IR")} متر</text>
      <text x={x + sw + 20} y={y + sh / 2} fill="#fff" fontSize="14" textAnchor="middle" transform={`rotate(-90 ${x + sw + 20} ${y + sh / 2})`}>{H.toLocaleString("fa-IR")} متر</text>
    </svg>
  );
}

const Opt = ({ type = "radio", name, checked, onChange, title, note, swatch }) => (
  <label className="q-opt"><input type={type} name={name} checked={checked} onChange={onChange} />{swatch && <i className="q-swatch" style={{ background: swatch }} />}{title}{note && <small>{note}</small>}</label>
);

const num = (v) => parseFloat(toLatinDigits(v).replace(/[٫,]/, ".")) || 0;
const STEPS = ["ابعاد", "محصول و قیمت", "نصب", "ثبت و پرداخت"];

/** استعلام دقیق (پنل کاربر)؛ عرض و ارتفاع می‌تواند از استعلام سریع بیاید. */
export default function QuoteCalculator() {
  const me = useSessionUser();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [params] = useSearchParams();
  const [size, setSize] = useState(() => ({ width: params.get("width") || "", height: params.get("height") || "" }));
  const [pick, setPick] = useState(null);
  const [installer, setInstaller] = useState("");
  const [priced, setPriced] = useState(null); // انتخابی که قیمتش نمایش داده شده
  const [open, setOpen] = useState("");
  const [error, setError] = useState("");
  const [otpOpen, setOtpOpen] = useState(false);
  const w = num(size.width), h = num(size.height);
  const quote = priced && buildQuote(w, h, priced, installer || "own");
  const stale = JSON.stringify(pick) !== JSON.stringify(priced);

  const next = (e) => {
    e.preventDefault();
    setError("");
    if (step === 0) {
      if (w <= 0 || w > 12 || h <= 0 || h > 8) return setError("عرض را تا ۱۲ متر و ارتفاع را تا ۸ متر وارد کنید.");
      const s = suggest(w, h);
      setPick(s);
      setPriced(s);
    }
    if (step === 1 && JSON.stringify(pick) !== JSON.stringify(priced)) return setPriced(pick);
    if (step === 2 && !installer) return setError("روش نصب را انتخاب کنید.");
    setStep(step + 1);
  };

  const bump = (k, d) => setSize((s) => ({ ...s, [k]: String(Math.min(k === "width" ? 12 : 8, Math.max(0.5, Math.round((num(s[k]) + d) * 10) / 10))) }));

  // پیش‌فاکتور ذخیره می‌شود و ثبت خرید و پرداخت در پنل ادامه پیدا می‌کند
  const goPanel = (user) => {
    setOtpOpen(false);
    try {
      saveDrafts(user.id, [{ ...quote, id: Date.now(), sent: false }, ...loadDrafts(user.id)]);
      navigate("/my/proforma");
    } catch {
      setError("ذخیره‌ی پیش‌فاکتور در مرورگر انجام نشد.");
    }
  };

  const titles = ["دهانه‌ی شما چه اندازه است؟", "ترکیب پیشنهادی برای این دهانه", "نصب با چه کسی باشد؟", "ادامه‌ی خرید در پنل شما"];
  const back = () => { setError(""); setStep(step - 1); };

  return (
    <div className="q">
      <ol className="q-steps">{STEPS.map((s, i) => <li key={s} className={i === step ? "now" : i < step ? "done" : ""} aria-current={i === step ? "step" : undefined}><i>{i < step ? "✓" : (i + 1).toLocaleString("fa-IR")}</i><span>{s}</span></li>)}</ol>
      <div className="q-grid">
        <form className="q-main" onSubmit={next} noValidate>
          <h3>{titles[step]}</h3>
          {step === 0 && params.get("width") && <p className="q-carried">عرض و ارتفاع از استعلام سریع شما وارد شده است؛ بقیه‌ی جزئیات را کامل کنید.</p>}

          {step === 0 && (
            <>
              <div className="q-dims">
                {[["width", "عرض", "3.5"], ["height", "ارتفاع", "2.8"]].map(([k, label, ph]) => (
                  <div key={k} className="q-dim">
                    <label htmlFor={`qc-${k}`}>{label} (متر)</label>
                    <div>
                      <button type="button" className="q-round" aria-label={`کم کردن ${label}`} onClick={() => bump(k, -0.1)}><Minus size={18} /></button>
                      <input id={`qc-${k}`} inputMode="decimal" placeholder={ph} value={size[k]} onChange={(e) => setSize({ ...size, [k]: e.target.value })} />
                      <button type="button" className="q-round" aria-label={`زیاد کردن ${label}`} onClick={() => bump(k, 0.1)}><Plus size={18} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              {Object.entries(OPTIONS).map(([k, o]) => (
                <div key={k} className="q-item">
                  <div className="q-item-head">
                    <div><small>{o.title}</small><strong>{o.items[pick[k]][0]}</strong></div>
                    <button type="button" className="q-link" aria-expanded={open === k} onClick={() => setOpen(open === k ? "" : k)}>{open === k ? "بستن" : "تغییر"}</button>
                  </div>
                  {open === k && <div className="q-opts">{Object.entries(o.items).map(([id, [name]]) => <Opt key={id} name={k} title={name} swatch={k === "blade" ? SLAT[id] : undefined} checked={pick[k] === id} onChange={() => setPick({ ...pick, [k]: id })} />)}</div>}
                </div>
              ))}
              <div className="q-opts">{Object.entries(EXTRAS).map(([k, [name]]) => <Opt key={k} type="checkbox" title={name} checked={pick[k]} onChange={(e) => setPick({ ...pick, [k]: e.target.checked })} />)}</div>
            </>
          )}

          {step === 2 && (
            <div className="q-opts">
              <Opt name="installer" title="نصب توسط ماردین" note="قیمت نصب پس از تماس شرکت، همراه با گارانتی" checked={installer === "company"} onChange={() => setInstaller("company")} />
              <Opt name="installer" title="نصاب خودم را دارم" note="گارانتی غیرفعال می‌شود" checked={installer === "own"} onChange={() => setInstaller("own")} />
            </div>
          )}

          {step === 3 && <p>با ثبت پیش‌فاکتور، به «خرید و پرداخت» می‌روید تا آدرس را انتخاب و سفارش را نهایی کنید.</p>}

          {error && <div className="q-error" role="alert">{error}</div>}
          <div className="q-bar">
          {step > 0 && quote && <div className={stale ? "q-mprice stale" : "q-mprice"}><span>{stale ? "نیاز به استعلام دوباره" : "قیمت محصولات"}</span><b>{toman(quote.total)} تومان</b></div>}
          <div className="q-nav">
            {step > 0 && <button type="button" className="q-btn ghost" onClick={back}><ArrowRight size={18} />قبلی</button>}
            {step === 1 && stale && <button key="requote" type="button" className="q-btn main" onClick={() => setPriced(pick)}><RefreshCw size={18} />استعلام دوباره‌ی قیمت</button>}
            {step < 3 && !(step === 1 && stale) && <button key="next" type="submit" className="q-btn main">{step === 0 ? "دیدن قیمت" : "تأیید و ادامه"}<ArrowLeft size={18} /></button>}
            {step === 3 && <button key="panel" type="button" className="q-btn main" onClick={() => (me?.token ? goPanel(me) : setOtpOpen(true))}><ShoppingBag size={18} />ثبت پیش‌فاکتور</button>}
          </div>
          </div>
        </form>

        <aside className="q-side">
          <Shutter w={w} h={h} blade={pick?.blade} />
          {step > 0 && quote ? (
            <div className={stale ? "q-ticket stale" : "q-ticket"} aria-live="polite">
              <small>{step === 1 ? "قیمت اولیه‌ی محصولات، بدون نصب" : installer === "company" ? "قیمت محصولات، با گارانتی" : "قیمت محصولات، بدون گارانتی"}</small>
              <div className="q-price">{toman(quote.total)} <em>تومان</em></div>
              {step > 1 && installer === "company" && <small>{INSTALL_NOTE}</small>}
              {stale && <small>انتخاب‌ها تغییر کرده؛ دوباره استعلام بگیرید.</small>}
            </div>
          ) : <p>ابعاد را وارد کنید تا طرح و قیمت کرکره‌ی خود را ببینید.</p>}
        </aside>
      </div>
      {step > 0 && quote && !stale && (
        <div className="q-detail">
          <h4>ریز محاسبه</h4>
          <p>ابعاد دهانه: {w.toLocaleString("fa-IR")} × {h.toLocaleString("fa-IR")} متر • مساحت محاسباتی: {Math.max(w * h, 3).toLocaleString("fa-IR", { maximumFractionDigits: 2 })} متر مربع</p>
          <div className="q-tablewrap">
            <table>
              <thead><tr><th>قلم</th><th>مقدار</th><th>قیمت واحد (تومان)</th><th>جمع (تومان)</th><th>گارانتی</th></tr></thead>
              <tbody>
                {quote.lines.map((l) => (
                  <tr key={l.label}>
                    <td>{l.label}</td>
                    <td>{l.qty.toLocaleString("fa-IR", { maximumFractionDigits: 2 })} {l.unit}</td>
                    <td>{toman(l.unitPrice)}</td>
                    <td>{toman(l.value)}</td>
                    <td>{step < 2 || !installer ? "بسته به روش نصب" : l.months ? `${l.months.toLocaleString("fa-IR")} ماه` : "ندارد"}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><th colSpan={3}>جمع محصولات (بدون نصب)</th><th colSpan={2}>{toman(quote.total)} تومان</th></tr></tfoot>
            </table>
          </div>
        </div>
      )}
      <OtpModal open={otpOpen} onClose={() => setOtpOpen(false)} onDone={goPanel} />
    </div>
  );
}
