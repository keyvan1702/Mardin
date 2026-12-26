import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Check, Phone, AlertCircle, Plus, CalendarDays } from "lucide-react";
import useSessionUser from "../../hooks/useSessionUser";
import { myInquiries } from "../../services/publicApi";
import { SERVICE_FLOW, SITE } from "../../data/siteContent";
import { fmtDate } from "../../utils/format";
import { STAGE_TOTAL, StageTrack, StatusPill, faNum } from "../../component/public/UserPanelBits";

export default function UserPanelTrack() {
  const [params] = useSearchParams();
  const me = useSessionUser();
  const mine = useMemo(() => myInquiries(me?.id), [me?.id]);
  const [code, setCode] = useState(params.get("code") || "");
  const [res, setRes] = useState(null);
  const [error, setError] = useState("");

  const run = (value = code) => {
    setError(""); setRes(null);
    const ref = String(value).trim().toUpperCase();
    if (!ref) { setError("کد پیگیری را وارد کنید."); return; }
    const own = mine.find((x) => x.ref.toUpperCase() === ref);
    if (!own) { setError("درخواستی با این کد در حساب شما پیدا نشد. کد را دوباره بررسی کنید یا با پشتیبانی تماس بگیرید."); return; }
    setRes(own);
  };

  useEffect(() => {
    const c = params.get("code");
    if (c) { setCode(c); run(c); }
    // eslint-disable-next-line
  }, [params, mine.length]);

  return (
    <div className="p-up-track-page">
      <header className="p-up-head">
        <div>
          <span className="p-eyebrow">پیگیری خدمات</span>
          <h1 className="p-up-title">پیگیری درخواست</h1>
          <p className="p-up-sub">کد پیگیری را وارد کنید یا یکی از درخواست‌های اخیرتان را انتخاب کنید.</p>
        </div>
      </header>

      <form className="p-up-sec" onSubmit={(e) => { e.preventDefault(); run(); }} noValidate>
        <div className="p-field">
          <label htmlFor="t-code">کد پیگیری</label>
          <div className="p-up-codebar">
            <input id="t-code" className="p-input" dir="ltr" placeholder="RQ-123456" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" />
            <button type="submit" className="p-btn p-btn-primary"><Search size={18} /> پیگیری</button>
          </div>
        </div>
        {error && <p className="p-alert p-alert-error" role="alert"><AlertCircle size={18} />{error}</p>}
        {mine.length > 0 && (
          <div className="p-up-recent">
            <small>درخواست‌های اخیر</small>
            <div>{mine.slice(0, 5).map((r) => <button key={r.ref} type="button" dir="ltr" onClick={() => { setCode(r.ref); run(r.ref); }}>{r.ref}</button>)}</div>
          </div>
        )}
      </form>

      {res ? (
        <section className="p-up-sec p-up-result" role="status" style={{ marginTop: 16 }}>
          <div className="p-up-last-top">
            <span className="p-badge">{res.service}</span>
            {res.urgent && <span className="p-badge p-badge-red">فوری</span>}
          </div>
          <div className="p-up-req-ref">
            <b dir="ltr" className="p-up-ref">{res.ref}</b>
            <span className="p-up-date"><CalendarDays size={14} /> {fmtDate(res.createdAt)}</span>
          </div>
          <StageTrack stage={res.stage} label={res.stageLabel} />
          <StatusPill stage={res.stage} label={res.stageLabel} />

          <ol className="p-up-steps">
            {SERVICE_FLOW.map((s, i) => {
              const n = i + 1;
              const state = res.stage >= STAGE_TOTAL || n < res.stage ? "done" : n === res.stage ? "now" : "todo";
              return (
                <li key={s.title} data-state={state}>
                  <span className="p-up-dot">{state === "done" ? <Check size={15} /> : faNum(n)}</span>
                  <span><b>{s.title}</b><small>{s.desc}</small></span>
                </li>
              );
            })}
          </ol>
          <a href={`tel:${SITE.phoneRaw}`} className="p-btn p-btn-ghost"><Phone size={17} /> تماس با پشتیبانی</a>
        </section>
      ) : (
        <p style={{ marginTop: 18, textAlign: "center" }}><Link to="/my/request" className="p-link"><Plus size={14} /> ثبت درخواست جدید</Link></p>
      )}
    </div>
  );
}
