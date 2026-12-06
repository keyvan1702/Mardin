import React, { useState } from "react";
import Modal from "./Modal";
import { FormFields, castValues, initialValues, validateFields } from "./FormFields";
import { apiErrorMessage } from "../../services/apiService";
import { useGeoVersion } from "../../services/geo";

/**
 * فرم افزودن/ویرایش در پنجره.
 * onSubmit(values) می‌تواند Error بیندازد؛ پیام آن بالای فرم نمایش داده می‌شود.
 */
// fields می‌تواند تابعی از مقدارهای فرم باشد (مثلاً شهرهای وابسته به استان انتخاب‌شده)
const FormDialog = ({ title, fields: fieldsProp, row, onSubmit, onClose, submitLabel = "ذخیره", size = "lg" }) => {
  useGeoVersion(); // با رسیدن استان/شهرها فرم دوباره رندر شود
  const resolve = (v) => (typeof fieldsProp === "function" ? fieldsProp(v) : fieldsProp);
  const [values, setValues] = useState(() => initialValues(resolve({ ...row }), row));
  const fields = resolve(values);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (key, v) => {
    setValues((s) => {
      const next = { ...s, [key]: v };
      // فیلدهای وابسته (مثل شهر بعد از تغییر استان) خالی می‌شوند
      fields.forEach((f) => { if (f.dependsOn === key) next[f.key] = ""; });
      return next;
    });
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateFields(fields, values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setFormError("");
    try {
      await onSubmit(castValues(fields, values)); // می‌تواند async باشد (درخواست API)
    } catch (err) {
      // خطاهای فیلدی ۴۲۲ کنار فیلد، بقیه بالای فرم
      if (err?.errors && Object.keys(err.errors).length) {
        const mapped = {};
        Object.entries(err.errors).forEach(([k, v]) => { if (fields.some((f) => f.key === k)) mapped[k] = Array.isArray(v) ? v[0] : String(v); });
        setErrors(mapped);
      }
      setFormError(apiErrorMessage(err, "ذخیره انجام نشد."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose} size={size}>
      <form className="modalform" onSubmit={submit} noValidate>
        {formError && (
          <p className="formerror" role="alert">
            {formError}
          </p>
        )}
        <FormFields fields={fields} values={values} errors={errors} onChange={change} />
        <footer className="modalfoot">
          <button type="button" className="btnsecondary" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" className="btnprimary" disabled={busy}>
            {busy ? "لطفاً صبر کنید..." : submitLabel}
          </button>
        </footer>
      </form>
    </Modal>
  );
};

export default FormDialog;
