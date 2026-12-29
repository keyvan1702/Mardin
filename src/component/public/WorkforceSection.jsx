import React, { useEffect, useState } from "react";
import { Briefcase } from "lucide-react";
import Field from "./Field";
import GeoSelect from "./GeoSelect";
import { api, apiErrorMessage } from "../../services/apiService";

const KIND = { technician: "نصاب", learner: "هنرجو" };
const STATUS = { pending: "در انتظار بررسی", approved: "تأیید شده", rejected: "رد شده" };

/** درخواست همکاری من: GET/PATCH /profile/workforce و POST .../applications */
export default function WorkforceSection({ flash }) {
  const [state, setState] = useState({ loaded: false, data: null });
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState({ requested_role: "technician", birth_date: "", address: "", province_id: "", city_id: "", has_driving_license: false });

  const fill = (data) => {
    setState({ loaded: true, data });
    if (data) setV((x) => ({ ...x, birth_date: (data.birthDate || "").slice(0, 10), address: data.address, has_driving_license: !!data.hasDrivingLicense, cv: undefined, photo: undefined }));
  };
  useEffect(() => {
    api.profile.workforce.get().then(fill).catch((e) => {
      setState({ loaded: true, data: null });
      if (e?.status !== 404) flash("error", apiErrorMessage(e));
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => {
    const t = e.target;
    const value = t.type === "checkbox" ? t.checked : t.type === "file" ? t.files[0] : t.value;
    setV((x) => ({ ...x, [k]: value }));
  };
  const d = state.data;

  const submit = async (e) => {
    e.preventDefault();
    if (!v.birth_date || v.address.trim().length < 8) { flash("error", "تاریخ تولد و آدرس کامل لازم است."); return; }
    if (!d && (!v.province_id || !v.city_id)) { flash("error", "استان و شهر را انتخاب کنید."); return; }
    setBusy(true);
    try {
      const common = { birth_date: v.birth_date, address: v.address.trim(), has_driving_license: v.has_driving_license, cv: v.cv, photo: v.photo };
      const data = d
        ? await api.profile.workforce.update(common)
        : await api.profile.workforce.apply({ ...common, requested_role: v.requested_role, province_id: Number(v.province_id), city_id: Number(v.city_id) });
      fill(data);
      setEditing(false);
      flash("ok", "درخواست همکاری ذخیره شد.");
    } catch (err) { flash("error", apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <section className="p-up-sec">
      <div className="p-up-sec-head"><span className="p-up-stat-ico"><Briefcase size={20} /></span><h3>همکاری با ماردین</h3></div>
      {!state.loaded && <p className="p-hint">در حال دریافت...</p>}
      {d && (
        <p>درخواست {KIND[d.requestedRole]}: <b>{STATUS[d.approvalStatus]}</b>{d.rejectionReason ? ` — ${d.rejectionReason}` : ""}</p>
      )}
      {state.loaded && !editing && (
        <div className="p-up-sec-actions">
          <button type="button" className="p-btn p-btn-ghost p-btn-sm" onClick={() => setEditing(true)}>{d ? "ویرایش درخواست" : "درخواست همکاری"}</button>
          {d && ["cv", "photo"].map((k) => <button key={k} type="button" className="p-link" onClick={() => api.profile.workforce.download(k).catch((e) => flash("error", apiErrorMessage(e)))}>{k === "cv" ? "دانلود رزومه" : "دانلود عکس"}</button>)}
        </div>
      )}
      {editing && (
        <form className="p-up-stack" onSubmit={submit} noValidate>
          {!d && (
            <Field label="نوع همکاری" htmlFor="wf-role">
              <select id="wf-role" className="p-input" value={v.requested_role} onChange={set("requested_role")}>
                <option value="technician">نصاب</option>
                <option value="learner">هنرجو</option>
              </select>
            </Field>
          )}
          <Field label="تاریخ تولد (میلادی)" htmlFor="wf-birth" required><input id="wf-birth" type="date" className="p-input" value={v.birth_date} onChange={set("birth_date")} /></Field>
          {!d && <GeoSelect province={v.province_id} city={v.city_id} onProvince={(p) => setV((x) => ({ ...x, province_id: p }))} onCity={(c) => setV((x) => ({ ...x, city_id: c }))} />}
          <Field label="آدرس" htmlFor="wf-addr" required><textarea id="wf-addr" className="p-textarea" rows={2} value={v.address} onChange={set("address")} /></Field>
          <label><input type="checkbox" checked={v.has_driving_license} onChange={set("has_driving_license")} /> گواهینامه‌ی رانندگی دارم</label>
          <div className="p-form-row">
            <Field label="رزومه (PDF)" htmlFor="wf-cv"><input id="wf-cv" type="file" accept=".pdf,.doc,.docx" onChange={set("cv")} /></Field>
            <Field label="عکس پرسنلی" htmlFor="wf-photo"><input id="wf-photo" type="file" accept="image/*" onChange={set("photo")} /></Field>
          </div>
          <div className="p-up-sec-actions">
            <button type="submit" disabled={busy} className="p-btn p-btn-dark p-btn-sm">ذخیره</button>
            <button type="button" className="p-btn p-btn-ghost p-btn-sm" onClick={() => setEditing(false)}>انصراف</button>
          </div>
        </form>
      )}
    </section>
  );
}
