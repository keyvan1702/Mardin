import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import Icon from "./Icon";
import { SERVICES } from "../../data/siteContent";

const fa = (n) => n.toLocaleString("fa-IR", { minimumIntegerDigits: 2 });

// مقصد «درخواست این خدمت»؛ گارانتی و پروژه‌های خاص با مشاوره شروع می‌شوند
export const serviceLink = (key) => `/request?type=${key === "warranty" || key === "project" ? "consult" : key}`;

/**
 * فهرست شماره‌دار خدمات (جدول‌واره)؛ هر ردیف مستقیم به ثبت درخواست همان خدمت می‌رود.
 * detailed=true: نکات هر خدمت هم نشان داده می‌شود (صفحه‌ی خدمات).
 */
export default function ServiceList({ detailed = false }) {
  return (
    <ol className="p-svc-list">
      {SERVICES.map((s, i) => (
        <li key={s.key} className="p-svc m-reveal">
          <span className="p-svc-n" aria-hidden="true">{fa(i + 1)}</span>
          <span className="p-icon-box p-svc-ico"><Icon name={s.icon} size={24} /></span>
          <div className="p-svc-body">
            <h3>{s.title}</h3>
            <p>{s.desc}</p>
            {detailed && (
              <ul className="p-svc-points">
                {s.points.map((pt) => <li key={pt}><Check size={16} />{pt}</li>)}
              </ul>
            )}
          </div>
          <Link to={serviceLink(s.key)} className="p-svc-go" aria-label={`درخواست ${s.title}`}>
            <ArrowLeft size={20} />
          </Link>
        </li>
      ))}
    </ol>
  );
}
