import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, ArrowLeft, Plus, Phone, Clock, CheckCircle2, Wrench, CalendarDays } from "lucide-react";
import useSessionUser from "../../hooks/useSessionUser";
import { myInquiries } from "../../services/publicApi";
import { SITE } from "../../data/siteContent";
import { fmtDate } from "../../utils/format";
import { StageTrack, StatusPill, faNum, isDone, trackHref } from "../../component/public/UserPanelBits";

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "شب بخیر";
  if (h < 12) return "صبح بخیر";
  if (h < 17) return "ظهر بخیر";
  if (h < 20) return "عصر بخیر";
  return "شب بخیر";
}

export default function UserPanelHome() {
  const me = useSessionUser();
  const list = useMemo(() => myInquiries(me?.id), [me?.id]);

  const stats = useMemo(() => {
    const done = list.filter(isDone).length;
    return { total: list.length, active: list.length - done, done };
  }, [list]);

  const last = list[0];
  const firstName = me?.name ? me.name.trim().split(/\s+/)[0] : "";

  return (
    <div className="p-up-home">
      <section className="p-up-hero">
        <div>
          <span className="p-eyebrow">پنل کاربری</span>
          <h1>{greeting()}{firstName ? `، ${firstName}` : ""}</h1>
          <p>درخواست‌های خدمات‌تان را پیگیری کنید و اطلاعات حساب‌تان را یکجا ببینید.</p>
        </div>
        <div className="p-up-hero-cta">
          <Link to="/my/request" className="p-btn p-btn-primary p-btn-lg"><Plus size={18} /> ثبت درخواست جدید</Link>
        </div>
      </section>

      <div className="p-up-stats">
        <div className="p-up-stat">
          <span className="p-up-stat-ico"><ClipboardList size={22} /></span>
          <div><b>{faNum(stats.total)}</b><small>کل درخواست‌ها</small></div>
        </div>
        <div className="p-up-stat p-up-stat-active">
          <span className="p-up-stat-ico"><Clock size={22} /></span>
          <div><b>{faNum(stats.active)}</b><small>در حال پیگیری</small></div>
        </div>
        <div className="p-up-stat p-up-stat-done">
          <span className="p-up-stat-ico"><CheckCircle2 size={22} /></span>
          <div><b>{faNum(stats.done)}</b><small>انجام‌شده</small></div>
        </div>
      </div>

      {last ? (
        <section className="p-up-card">
          <div className="p-up-card-head">
            <h2>آخرین درخواست شما</h2>
            <Link to="/my/requests" className="p-link">همه <ArrowLeft size={14} /></Link>
          </div>
          <div className="p-up-last">
            <div className="p-up-last-top">
              <span className="p-badge">{last.service}</span>
              <b dir="ltr" className="p-up-ref">{last.ref}</b>
            </div>
            <StageTrack stage={last.stage} label={last.stageLabel} />
            <div className="p-up-last-foot">
              <StatusPill stage={last.stage} label={last.stageLabel} />
              <span className="p-up-date"><CalendarDays size={14} /> {fmtDate(last.createdAt)}</span>
            </div>
            <Link to={trackHref(last)} className="p-btn p-btn-ghost p-btn-sm">پیگیری درخواست <ArrowLeft size={15} /></Link>
          </div>
        </section>
      ) : (
        <section className="p-up-empty">
          <span className="p-up-empty-ico"><ClipboardList size={34} /></span>
          <h2>هنوز درخواستی ثبت نکرده‌اید</h2>
          <p>اگر کرکره برقی، درب جکی یا سایبان برقی‌تان مشکل دارد یا قصد نصب دارید، همین حالا درخواست بدهید.</p>
          <div className="p-up-empty-actions">
            <Link to="/my/request" className="p-btn p-btn-primary"><Plus size={16} /> ثبت درخواست جدید</Link>
          </div>
        </section>
      )}

      <div className="p-up-quick">
        <Link to="/my/request" className="p-up-quick-item"><span className="p-icon-box"><Wrench size={22} /></span><div><b>ثبت درخواست خدمات</b><small>نصب، تعمیر، سرویس، قطعات</small></div><ArrowLeft size={16} /></Link>
        <Link to="/my/requests" className="p-up-quick-item"><span className="p-icon-box"><ClipboardList size={22} /></span><div><b>درخواست‌های من</b><small>وضعیت همه‌ی درخواست‌ها</small></div><ArrowLeft size={16} /></Link>
        <a href={`tel:${SITE.phoneRaw}`} className="p-up-quick-item"><span className="p-icon-box"><Phone size={22} /></span><div><b>تماس با پشتیبانی</b><small dir="ltr" style={{ textAlign: "right" }}>{SITE.phone}</small></div><ArrowLeft size={16} /></a>
      </div>
    </div>
  );
}
