import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, ArrowLeft, Plus, CalendarDays, Search, Phone, Zap } from "lucide-react";
import useSessionUser from "../../hooks/useSessionUser";
import CustomerInstallRequests from "../../component/public/CustomerInstallRequests";
import { myInquiries } from "../../services/publicApi";
import { SITE } from "../../data/siteContent";
import { fmtDate } from "../../utils/format";
import { StageTrack, StatusPill, faNum, isDone, trackHref } from "../../component/public/UserPanelBits";

const FILTERS = [
  { key: "all", label: "همه", test: () => true },
  { key: "active", label: "در حال پیگیری", test: (r) => !isDone(r) },
  { key: "done", label: "انجام‌شده", test: isDone },
];

export default function UserPanelRequests() {
  const me = useSessionUser();
  const list = useMemo(() => myInquiries(me?.id), [me?.id]);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.key, list.filter(f.test).length])), [list]);
  const shown = useMemo(() => {
    const test = FILTERS.find((f) => f.key === filter).test;
    const term = q.trim().toLowerCase();
    return list.filter((r) => test(r) && (!term || r.ref.toLowerCase().includes(term) || String(r.service).includes(term)));
  }, [list, filter, q]);

  return (
    <div className="p-up-requests">
      <header className="p-up-head">
        <div>
          <span className="p-eyebrow">پیگیری خدمات</span>
          <h1 className="p-up-title">درخواست‌های من</h1>
          <p className="p-up-sub">وضعیت همه‌ی درخواست‌هایی که تا حالا ثبت کرده‌اید.</p>
        </div>
        <Link to="/my/request" className="p-btn p-btn-primary"><Plus size={16} /> ثبت درخواست جدید</Link>
      </header>

      {me?.roles?.includes("customer") && <CustomerInstallRequests />}

      {list.length > 0 && (
        <div className="p-up-toolbar">
          <div className="p-up-seg" role="group" aria-label="فیلتر درخواست‌ها">
            {FILTERS.map((f) => (
              <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
                {f.label} <span className="p-up-count">{faNum(counts[f.key])}</span>
              </button>
            ))}
          </div>
          {list.length > 4 && (
            <label className="p-up-search">
              <Search size={18} />
              <input className="p-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو با کد پیگیری یا نوع خدمت" aria-label="جستجو در درخواست‌ها" />
            </label>
          )}
        </div>
      )}

      {shown.length === 0 ? (
        <div className="p-up-empty">
          <span className="p-up-empty-ico"><ClipboardList size={34} /></span>
          <h2>{list.length === 0 ? "هنوز درخواستی ثبت نکرده‌اید" : "موردی پیدا نشد"}</h2>
          <p>{list.length === 0 ? "برای ثبت درخواست جدید روی دکمه‌ی زیر بزنید؛ اگر سوالی دارید با پشتیبانی تماس بگیرید." : "فیلتر یا عبارت جستجو را تغییر دهید."}</p>
          <div className="p-up-empty-actions">
            <Link to="/my/request" className="p-btn p-btn-primary"><Plus size={16} /> ثبت درخواست</Link>
            <a href={`tel:${SITE.phoneRaw}`} className="p-btn p-btn-ghost"><Phone size={16} /> تماس با پشتیبانی</a>
          </div>
        </div>
      ) : (
        <ul className="p-up-reqlist">
          {shown.map((r) => (
            <li key={r.ref} className="p-up-req">
              <div className="p-up-req-top">
                <div className="p-up-req-tags">
                  <span className="p-badge">{r.service}</span>
                  {r.urgent && <span className="p-badge p-badge-red"><Zap size={12} /> فوری</span>}
                </div>
                <span className="p-up-date"><CalendarDays size={14} /> {fmtDate(r.createdAt)}</span>
              </div>
              <div className="p-up-req-ref"><b dir="ltr" className="p-up-ref">{r.ref}</b></div>
              <StageTrack stage={r.stage} label={r.stageLabel} />
              <div className="p-up-req-foot">
                <StatusPill stage={r.stage} label={r.stageLabel} />
                <Link to={trackHref(r)} className="p-btn p-btn-ghost p-btn-sm">پیگیری <ArrowLeft size={15} /></Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
