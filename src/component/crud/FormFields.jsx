import React, { useEffect, useState } from "react";
import Switch from "../ui/Switch";
import { toLatinDigits } from "../../utils/format";
import { ensureAspect } from "../../utils/image";

/**
 * فیلدهای فرم بر اساس تعریف: { key, label, type, required, options, span, placeholder, dir, readOnly, hint, default }
 * type: text | tel | email | password | number | money | select | textarea | date | time | switch | file
 * file: { accept, maxKB, aspect: [3, 4] } — مقدار فرم یک File است؛ با aspect، تصویر خودکار و وسط‌چین به آن نسبت برش می‌خورد؛ dependsOn: "key" یعنی با تغییر آن فیلد، این فیلد خالی می‌شود
 * maxLen: حداکثر طول متن
 */
const digits = (v) => toLatinDigits(v).replace(/[^0-9]/g, "");

const optionList = (opts = []) => opts.map((o) => (typeof o === "string" ? { value: o, label: o } : o));

// انتخاب فایل؛ اگر aspect داده شده باشد تصویر به آن نسبت برش می‌خورد و پیش‌نمایش نشان داده می‌شود
function FileControl({ f, value, err, common, onChange }) {
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!f.aspect || !value || !value.type?.startsWith("image/")) { setPreview(""); return undefined; }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value, f.aspect]);

  const pick = async (e) => {
    const file = e.target.files?.[0];
    setNote("");
    if (!file) { onChange(f.key, ""); return; }
    if (!f.aspect) { onChange(f.key, file); return; }
    try {
      const [rw, rh] = f.aspect;
      const res = await ensureAspect(file, rw, rh);
      if (res.cropped) setNote(`تصویر به‌صورت خودکار از وسط به نسبت ${rw}:${rh} برش خورد.`);
      onChange(f.key, res.file);
    } catch (ex) {
      e.target.value = "";
      onChange(f.key, "");
      setNote(ex.message || "پردازش تصویر انجام نشد.");
    }
  };

  return (
    <>
      <span className="fieldbox fieldbox-file" data-invalid={err ? "" : undefined}>
        <input {...common} type="file" accept={f.accept} onChange={pick} />
      </span>
      {preview && <img className="filethumb" src={preview} alt="پیش‌نمایش" />}
      {note && <span className="fieldhint">{note}</span>}
    </>
  );
}

export function FormFields({ fields, values, errors = {}, onChange, autoFocusFirst = true }) {
  const firstEditable = fields.find((f) => !f.readOnly && f.type !== "switch")?.key;

  return (
    <div className="formgrid">
      {fields.map((f) => {
        const id = `f-${f.key}`;
        const value = values[f.key];
        const err = errors[f.key];
        const wide = f.span === 2 ? "full" : "";
        const common = {
          id,
          disabled: !!f.readOnly,
          autoFocus: autoFocusFirst && f.key === firstEditable,
          "aria-invalid": err ? true : undefined,
          placeholder: f.placeholder,
        };

        if (f.type === "switch") {
          return (
            <div key={f.key} className={`field ${wide}`}>
              <Switch checked={!!value} onChange={(v) => onChange(f.key, v)} label={f.label} disabled={f.readOnly} />
              {f.hint && <span className="fieldhint">{f.hint}</span>}
            </div>
          );
        }

        let control;
        switch (f.type) {
          case "textarea":
            control = (
              <span className="fieldbox fieldbox-textarea" data-invalid={err ? "" : undefined}>
                <textarea {...common} rows={f.rows || 3} value={value} onChange={(e) => onChange(f.key, e.target.value)} />
              </span>
            );
            break;
          case "select":
            control = (
              <span className="fieldbox" data-invalid={err ? "" : undefined}>
                <select {...common} value={value} onChange={(e) => onChange(f.key, e.target.value)}>
                  <option value="">{f.placeholder || "انتخاب کنید"}</option>
                  {optionList(f.options).map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </span>
            );
            break;
          case "file":
            control = <FileControl f={f} value={value} err={err} common={common} onChange={onChange} />;
            break;
          case "number":
          case "money":
          case "tel":
            control = (
              <span className="fieldbox" data-invalid={err ? "" : undefined}>
                <input
                  {...common}
                  inputMode={f.type === "tel" ? "tel" : "numeric"}
                  dir="ltr"
                  value={value}
                  onChange={(e) => onChange(f.key, digits(e.target.value))}
                />
                {f.type === "money" && <span className="fieldsuffix">تومان</span>}
              </span>
            );
            break;
          case "email":
          case "password":
          case "date":
          case "time":
            control = (
              <span className="fieldbox" data-invalid={err ? "" : undefined}>
                <input
                  {...common}
                  type={f.type}
                  dir={f.type === "date" || f.type === "time" ? undefined : "ltr"}
                  autoComplete={f.type === "password" ? "new-password" : undefined}
                  value={value}
                  onChange={(e) => onChange(f.key, e.target.value)}
                />
              </span>
            );
            break;
          default:
            control = (
              <span className="fieldbox" data-invalid={err ? "" : undefined}>
                <input {...common} dir={f.dir} value={value} onChange={(e) => onChange(f.key, e.target.value)} />
              </span>
            );
        }

        return (
          <label key={f.key} className={`field ${wide}`} htmlFor={id}>
            <span className="fieldlabel">
              {f.label}
              {f.required && <span className="fieldreq"> *</span>}
            </span>
            {control}
            {err ? <span className="fielderror">{err}</span> : f.hint ? <span className="fieldhint">{f.hint}</span> : null}
          </label>
        );
      })}
    </div>
  );
}

// مقدار اولیه‌ی فرم؛ row = ردیف موجود (ویرایش) یا خالی (جدید)
export function initialValues(fields, row) {
  const out = {};
  fields.forEach((f) => {
    const existing = f.type === "file" ? undefined : row?.[f.key];
    if (f.type === "file") out[f.key] = "";
    else if (existing !== undefined && existing !== null) out[f.key] = f.type === "switch" ? !!existing : String(existing);
    else if (f.type === "switch") out[f.key] = f.default ?? false;
    else if (f.default === "today") out[f.key] = new Date().toISOString().slice(0, 10);
    else out[f.key] = f.default ?? "";
  });
  return out;
}

export function validateFields(fields, values) {
  const errors = {};
  fields.forEach((f) => {
    if (f.type === "switch") return;
    const raw = values[f.key];
    const v = String(raw ?? "").trim();
    if (f.type === "file") {
      if (f.required && !raw) errors[f.key] = "انتخاب فایل الزامی است.";
      else if (raw && f.maxKB && raw.size > f.maxKB * 1024) errors[f.key] = `حجم فایل نباید بیشتر از ${Math.round(f.maxKB / 1024)} مگابایت باشد.`;
      return;
    }
    if (f.required && !v) errors[f.key] = "این فیلد الزامی است.";
    else if (v && f.type === "email" && !/^\S+@\S+\.\S+$/.test(v)) errors[f.key] = "ایمیل معتبر نیست.";
    else if (v && f.type === "tel" && f.phone !== false && !/^0?9\d{9}$/.test(v) && f.strictPhone) errors[f.key] = "شماره موبایل معتبر نیست.";
    else if (v && f.maxLen && v.length > f.maxLen) errors[f.key] = `حداکثر ${f.maxLen} نویسه مجاز است.`;
    else if (v && f.min != null && Number(v) < f.min) errors[f.key] = `حداقل ${f.min} است.`;
  });
  return errors;
}

export function castValues(fields, values) {
  const out = { ...values };
  fields.forEach((f) => {
    if (f.type === "number" || f.type === "money") out[f.key] = values[f.key] === "" ? 0 : Number(values[f.key]);
    else if (typeof out[f.key] === "string") out[f.key] = out[f.key].trim();
  });
  return out;
}
