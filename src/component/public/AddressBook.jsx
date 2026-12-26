import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { MapPin, Pencil, Trash2 } from "lucide-react";
import Field from "./Field";
import GeoSelect from "./GeoSelect";
import { api, apiErrorMessage } from "../../services/apiService";
import { useProvinces } from "../../services/geo";
import { loadAddresses, writeAddresses } from "../../services/addresses";

const EMPTY = { province: "", city: "", address: "" };

/** افزودن، ویرایش و حذف آدرس‌ها. انتخاب آدرس در صفحه‌ی خرید انجام می‌شود. */
export default function AddressBook({ userId, profile, onSaved, flash }) {
  const [list, setList] = useState(() => loadAddresses(userId, profile));
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const provinces = useProvinces();
  const ref = useRef(null);
  const { hash } = useLocation();
  useEffect(() => { if (hash === "#addresses") ref.current?.scrollIntoView({ behavior: "smooth" }); }, [hash]);
  const set = (k) => (v) => setForm((s) => ({ ...s, [k]: v }));
  const reset = () => { setForm(EMPTY); setEditing(null); };
  const commit = (next) => { setList(next); writeAddresses(userId, next); };

  const save = async () => {
    const address = form.address.trim();
    if (!form.province || !form.city || address.length < 8) return flash("error", "استان، شهر و آدرس کامل را وارد کنید.");
    setBusy(true);
    try {
      onSaved(await api.profile.customer.save({ address, province_id: Number(form.province), city_id: Number(form.city) }));
      const item = { id: editing ?? Date.now(), province: form.province, city: form.city, address };
      commit(editing === null ? [...list, item] : list.map((a) => (a.id === editing ? item : a)));
      flash("ok", editing === null ? "آدرس اضافه شد." : "آدرس ویرایش شد.");
      reset();
    } catch (e) {
      flash("error", apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = (id) => {
    if (!window.confirm("این آدرس حذف شود؟")) return;
    commit(list.filter((a) => a.id !== id));
    if (id === editing) reset();
  };

  return (
    <div ref={ref} className="p-form">
      {list.map((a) => (
        <div key={a.id} className={a.id === editing ? "ab-card editing" : "ab-card"}>
          <MapPin size={20} />
          <div><strong>{provinces.find((p) => String(p.value) === a.province)?.label}</strong>{a.address}</div>
          <button type="button" className="ab-act" aria-label="ویرایش آدرس" onClick={() => { setEditing(a.id); setForm({ province: a.province, city: a.city, address: a.address }); }}><Pencil size={18} /></button>
          <button type="button" className="ab-act del" aria-label="حذف آدرس" onClick={() => remove(a.id)}><Trash2 size={18} /></button>
        </div>
      ))}
      <div className="ab-form">
        <strong>{editing === null ? "افزودن آدرس" : "ویرایش آدرس"}</strong>
        <GeoSelect province={form.province} city={form.city} onProvince={set("province")} onCity={set("city")} />
        <Field label="آدرس کامل" htmlFor="ab-address" required>
          <textarea id="ab-address" rows={3} autoComplete="street-address" placeholder="خیابان، کوچه، پلاک و واحد" value={form.address} onChange={(e) => set("address")(e.target.value)} />
        </Field>
        <div className="ab-btns">
          <button type="button" className="q-btn main" disabled={busy} onClick={save}>{editing === null ? "افزودن آدرس" : "ذخیره‌ی تغییرات"}</button>
          {editing !== null && <button type="button" className="q-btn ghost" onClick={reset}>انصراف</button>}
        </div>
      </div>
    </div>
  );
}
