import React, { useEffect, useState } from "react";
import Panel from "./ui/Panel";
import { api, apiErrorMessage } from "../services/apiService";
import { fmtDateTime, tofa } from "../utils/format";

const GROUPS = { summary: "خلاصه", workforce: "نیروی کار", installations: "نصب‌ها", catalog: "محصولات" };
// نام کلیدها در api.json مشخص نشده؛ کلید ناشناخته همان‌طور نمایش داده می‌شود
const WORDS = {
  users: "کاربران", customers: "مشتریان", technicians: "نصاب‌ها", learners: "هنرجوها", products: "محصولات", categories: "دسته‌بندی‌ها",
  installations: "نصب‌ها", invoices: "فاکتورها", qr: "QR", codes: "کد", total: "کل", active: "فعال", inactive: "غیرفعال", pending: "در انتظار",
  approved: "تأییدشده", rejected: "ردشده", unused: "آزاد", assigned: "متصل", deactivated: "غیرفعال‌شده", warranties: "گارانتی", warranty: "گارانتی",
  expired: "منقضی", expiring: "رو به پایان", today: "امروز", month: "این ماه", requests: "درخواست‌ها", missions: "مأموریت‌ها", out: "تمام", of: "", stock: "موجودی",
};
const label = (key) => String(key).split("_").map((w) => (w in WORDS ? WORDS[w] : w)).filter(Boolean).join(" ");

const ServerStats = () => {
  const [state, setState] = useState({ data: null, error: "" });
  useEffect(() => {
    api.dashboard().then((data) => setState({ data, error: "" })).catch((e) => setState({ data: null, error: apiErrorMessage(e) }));
  }, []);
  const { data, error } = state;
  return (
    <Panel title="آمار سامانه" hint="مستقیم از سرور">
      {error && <p className="muted">{error}</p>}
      {!data && !error && <p className="muted">در حال دریافت...</p>}
      {data && (
        <div className="serverstats">
          {Object.entries(GROUPS).map(([key, title]) => {
            const rows = Object.entries(data[key] || {});
            if (!rows.length) return null;
            return (
              <div key={key}>
                <h4>{title}</h4>
                <dl>{rows.map(([k, v]) => <div key={k}><dt>{label(k)}</dt><dd>{tofa(v)}</dd></div>)}</dl>
              </div>
            );
          })}
          {data.activity?.length > 0 && (
            <div>
              <h4>آخرین فعالیت‌ها</h4>
              <dl>{data.activity.slice(0, 5).map((a) => <div key={a.id}><dt>{a.description}</dt><dd>{a.created_at ? fmtDateTime(a.created_at) : "—"}</dd></div>)}</dl>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
};

export default ServerStats;
