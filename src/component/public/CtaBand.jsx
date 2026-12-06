import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Phone } from "lucide-react";
import { SITE } from "../../data/siteContent";

/** نوار فراخوان پایان صفحه‌ها. */
export default function CtaBand({ title = "برای پروژه‌ی خود", accent = "مشاوره‌ی رایگان", text = "کارشناسان ماردین بعد از ثبت درخواست، در سریع‌ترین زمان با شما تماس می‌گیرند.", to = "/request", label = "ثبت درخواست" }) {
  return (
    <section className="p-section" style={{ paddingTop: 0 }}>
      <div className="p-wrap">
        <div className="p-cta">
          <div>
            <h2>{title} <em>{accent}</em> بگیرید</h2>
            <p>{text}</p>
          </div>
          <div className="p-cta-actions">
            <Link to={to} className="p-btn p-btn-primary p-btn-lg">{label} <ArrowLeft size={18} /></Link>
            <a href={`tel:${SITE.phoneRaw}`} className="p-btn p-btn-light p-btn-lg"><Phone size={18} /> {SITE.phone}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
