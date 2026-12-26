import React from "react";
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { PHOTOS } from "../../data/siteContent";

/** هدر مشترک صفحه‌های داخلی: عکس در قوس، خط طلایی، عنوان و توضیح (+ دکمه‌ها). */
export default function PageHero({ crumbs = [], title, accent, subtitle, image, actions, meta, children }) {
  return (
    <header className="p-hero">
      <div className="p-hero-bg" style={{ backgroundImage: `url(${image || PHOTOS.shutter})` }} aria-hidden="true" />
      <div className="p-wrap">
        <nav className="p-crumbs" aria-label="مسیر صفحه">
          <Link to="/">صفحه اصلی</Link>
          {crumbs.map((c) => (
            <React.Fragment key={c.label}>
              <ChevronLeft size={14} aria-hidden="true" />
              {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
            </React.Fragment>
          ))}
        </nav>
        <h1>{title}{accent && <> <em>{accent}</em></>}</h1>
        {subtitle && <p>{subtitle}</p>}
        {actions && <div className="p-hero-actions">{actions}</div>}
        {meta && <div className="p-hero-meta">{meta}</div>}
        {children}
      </div>
    </header>
  );
}
