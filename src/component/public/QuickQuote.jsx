import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Calculator, MoveHorizontal, MoveVertical, Zap } from "lucide-react";
import { quickEstimate, toman } from "../../services/quote";
import { toLatinDigits } from "../../utils/format";
import shutterArt from "../../assets/quote-shutter.webp";
import shutterArtMobile from "../../assets/quote-shutter-mobile.webp";

import "../../assets/style/quote.css";

const num = (v) => parseFloat(toLatinDigits(v).replace(/[٫,]/, ".")) || 0;
const FIELDS = [
  { key: "width", label: "عرض دهنه (متر)", placeholder: "مثال: ۳٫۵", icon: MoveHorizontal },
  { key: "height", label: "طول دهنه (متر)", placeholder: "مثال: ۲٫۸", icon: MoveVertical },
];

/** برآورد سریع: عرض و طول ← قیمت تقریبی ← «ادامه با جزئیات» در پنل (/my/quote) با همان ابعاد. */
export default function QuickQuote() {
  const navigate = useNavigate();
  const [size, setSize] = useState({ width: "", height: "" });
  const [price, setPrice] = useState(null);
  const [error, setError] = useState("");
  const w = num(size.width), h = num(size.height);

  const change = (k) => (e) => { setSize((s) => ({ ...s, [k]: e.target.value })); setPrice(null); setError(""); };
  const submit = (e) => {
    e.preventDefault();
    if (w <= 0 || w > 12 || h <= 0 || h > 8) return setError("عرض را تا ۱۲ متر و طول را تا ۸ متر وارد کنید.");
    setPrice(quickEstimate(w, h));
  };
  // مهمان اول وارد می‌شود و بعد با همین ابعاد به پنل برمی‌گردد
  const detailed = () => navigate(`/my/quote?width=${w}&height=${h}`);

  return (
    <div className="qk-wrap">
      <span className="qk-badge"><Zap size={18} fill="currentColor" />سریع و آسان</span>
      <div className="qk">
        <form className="qk-body" onSubmit={submit} noValidate>
          <h3>استعلام قیمت آنلاین<em>کرکره برقی</em></h3>
          <p className="qk-lead">فقط کافیست عرض و طول دهنه را وارد کنید تا برآورد قیمت را دریافت کنید.</p>

          <div className="qk-fields">
            {FIELDS.map(({ key, label, placeholder, icon: I }) => (
              <label key={key} htmlFor={`qq-${key}`}>
                <span><I size={20} />{label}</span>
                <input id={`qq-${key}`} inputMode="decimal" autoComplete="off" placeholder={placeholder} value={size[key]} onChange={change(key)} />
              </label>
            ))}
          </div>

          {error && <div className="q-error" role="alert">{error}</div>}

          {price === null ? (
            <button type="submit" className="qk-btn"><Calculator size={24} />مشاهده قیمت</button>
          ) : (
            <div className="qk-result" aria-live="polite">
              <small>قیمت تقریبی، بدون هزینه‌ی نصب</small>
              <b>{toman(price)} <span>تومان</span></b>
              <button type="button" className="qk-btn" onClick={detailed}>ادامه با جزئیات<ArrowLeft size={22} /></button>
            </div>
          )}
        </form>
        <picture className="qk-art">
          <source media="(max-width: 860px)" srcSet={shutterArtMobile} width="670" height="440" />
          <img src={shutterArt} alt="کرکره‌ی برقی مغازه" width="670" height="955" loading="lazy" />
        </picture>
      </div>
    </div>
  );
}
