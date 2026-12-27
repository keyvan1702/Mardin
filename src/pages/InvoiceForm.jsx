import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LuArrowRight, LuPlus, LuTrash2, LuSave, LuSend } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import FormSection from "../component/ui/FormSection";
import { FormFields, initialValues, validateFields } from "../component/crud/FormFields";
import { useToast } from "../component/ToastContext";
import { db } from "../services/store";
import useCustomers from "../hooks/useCustomers";
import useProducts from "../hooks/useProducts";
import { api, apiErrorMessage, PRODUCT_UNITS } from "../services/apiService";
import { INVOICE_TYPES, ITEM_TYPES } from "../services/labels";
import { toInt, toQty } from "../utils/number";
import { tofa } from "../utils/format";

const newRow = (item_type = "product") => ({ id: Math.random().toString(36).slice(2), item_type, product_id: "", name: "", unit: item_type === "product" ? "piece" : "مورد", qty: "1", price: "" });

// ثبت فاکتور بر اساس محصول (/finance/new)؛ پیش‌نویس روی سرور ساخته می‌شود
const InvoiceForm = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { customers, error: customersError } = useCustomers();
  const { products, error: productsError } = useProducts();

  // اگر از صفحه‌ی یک درخواست آمده باشیم، مشتری و خدمت آن از قبل پر می‌شود
  const [mission] = useState(() => (params.get("request") ? db.get("missions", params.get("request")) : null));

  const FIELDS = [
    { key: "customer_id", label: "مشتری", type: "select", required: true, options: customers.map((c) => ({ value: c.id, label: `${c.name} — ${c.phone}` })) },
    { key: "type", label: "نوع فاکتور", type: "select", required: true, default: "sale", options: Object.entries(INVOICE_TYPES).map(([value, label]) => ({ value, label })) },
    { key: "issue_date", label: "تاریخ صدور", type: "date", required: true, default: "today" },
    { key: "buyer_name", label: "نام خریدار", type: "text", required: true, maxLen: 255 },
    { key: "buyer_phone", label: "تلفن خریدار", type: "tel", maxLen: 15 },
    { key: "buyer_national_id", label: "کد ملی / شناسه ملی", type: "text", maxLen: 20, dir: "ltr" },
    { key: "buyer_postal_code", label: "کد پستی", type: "text", maxLen: 15, dir: "ltr" },
    { key: "buyer_address", label: "نشانی خریدار", type: "textarea", span: 2 },
  ];
  const EXTRA = [
    { key: "discount_amount", label: "تخفیف", type: "money" },
    { key: "extra_costs_amount", label: "هزینه‌های جانبی", type: "money" },
    { key: "note", label: "توضیحات", type: "textarea", span: 2 },
  ];

  const [values, setValues] = useState(() => ({
    ...initialValues([...FIELDS, ...EXTRA], mission ? { customer_id: mission.customerId, buyer_name: mission.customer, buyer_phone: mission.phone, type: "repair" } : null),
  }));
  const [rows, setRows] = useState(() => (mission ? [{ ...newRow("service"), name: mission.service, price: String(mission.price || "") }] : [newRow()]));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [createdId, setCreatedId] = useState(null); // ذخیره شد ولی ارسال شکست خورد: فاکتور تکراری نسازیم

  const change = (k, v) => {
    setValues((s) => {
      const next = { ...s, [k]: v };
      const c = k === "customer_id" && customers.find((x) => String(x.id) === v);
      if (c) Object.assign(next, { buyer_name: c.name, buyer_phone: c.phone, buyer_address: c.address });
      return next;
    });
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const setRow = (rid, patch) => setRows((rs) => rs.map((r) => (r.id === rid ? { ...r, ...patch } : r)));
  const pickProduct = (rid, pid) => {
    const p = products.find((x) => String(x.id) === pid);
    setRow(rid, p ? { product_id: pid, name: p.name, unit: p.unit, price: String(p.price) } : { product_id: "", name: "", price: "" });
  };

  const subtotal = rows.reduce((s, r) => s + Math.round(toQty(r.qty) * toInt(r.price)), 0);
  const total = Math.max(0, subtotal - toInt(values.discount_amount) + toInt(values.extra_costs_amount));

  const save = async (send) => {
    const errs = validateFields(FIELDS, values);
    const filled = rows.filter((r) => r.name.trim() || r.product_id);
    let itemsError = "";
    if (!filled.length) itemsError = "حداقل یک ردیف را کامل کنید.";
    else if (filled.some((r) => r.item_type === "product" && !r.product_id)) itemsError = "برای هر ردیف محصول، محصول را از فهرست انتخاب کنید.";
    else if (filled.some((r) => !toQty(r.qty))) itemsError = "تعداد هر ردیف باید بیشتر از صفر باشد.";
    setErrors(errs);
    setFormError(itemsError);
    if (Object.keys(errs).length || itemsError) return;

    setBusy(true);
    let id = createdId;
    try {
      if (!id) {
        const row = await api.invoices.create({
          customer_id: Number(values.customer_id),
          type: values.type,
          issue_date: values.issue_date,
          buyer_name: values.buyer_name.trim(),
          buyer_phone: values.buyer_phone || null,
          buyer_national_id: values.buyer_national_id || null,
          buyer_postal_code: values.buyer_postal_code || null,
          buyer_address: values.buyer_address || null,
          discount_amount: toInt(values.discount_amount),
          extra_costs_amount: toInt(values.extra_costs_amount),
          note: values.note || null,
          items: filled.map((r) => ({
            item_type: r.item_type,
            product_id: r.item_type === "product" ? Number(r.product_id) : null,
            name: r.name.trim(),
            quantity: toQty(r.qty),
            unit: r.unit,
            unit_price: toInt(r.price),
          })),
        });
        id = row.id;
        setCreatedId(id);
      }
      if (send) await api.invoices.action(id, "submit");
      toast.success(send ? "فاکتور ثبت و برای بررسی ارسال شد" : "فاکتور ثبت شد");
      navigate(`/dashboard/finance/${id}`);
    } catch (err) {
      if (id) {
        toast.error(`فاکتور ذخیره شد ولی ارسال نشد: ${apiErrorMessage(err)}`);
        navigate(`/dashboard/finance/${id}`);
      } else setFormError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modulepage">
      <PageHeader
        title="ثبت فاکتور"
        subtitle="محصولات را انتخاب کنید؛ قیمت از کاتالوگ پر می‌شود"
        actions={<button type="button" className="btnsecondary" onClick={() => navigate("/dashboard/finance")}><LuArrowRight /> بازگشت</button>}
      />
      <form className="formcard formcard-flush" onSubmit={(e) => { e.preventDefault(); save(false); }} noValidate>
        {(formError || customersError || productsError) && <p className="formerror formerror-inline" role="alert">{formError || customersError || productsError}</p>}

        <FormSection title="اقلام" hint="محصولات، و در صورت نیاز خدمت یا هزینه‌ی اضافه">
          <div className="itemrows">
            <div className="itemrow itemrow-head" aria-hidden="true">
              <span>نوع</span><span>محصول / شرح</span><span>تعداد</span><span>قیمت واحد (تومان)</span><span>جمع</span><span />
            </div>
            {rows.map((r) => (
              <div key={r.id} className="itemrow">
                <span className="fieldbox">
                  <select value={r.item_type} onChange={(e) => setRow(r.id, { ...newRow(e.target.value), id: r.id })} aria-label="نوع">
                    {Object.entries(ITEM_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </span>
                <span className="fieldbox">
                  {r.item_type === "product" ? (
                    <select value={r.product_id} onChange={(e) => pickProduct(r.id, e.target.value)} aria-label="محصول">
                      <option value="">انتخاب محصول</option>
                      {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({PRODUCT_UNITS[p.unit] || p.unit})</option>)}
                    </select>
                  ) : (
                    <input value={r.name} maxLength={255} onChange={(e) => setRow(r.id, { name: e.target.value })} placeholder="شرح" aria-label="شرح" />
                  )}
                </span>
                <span className="fieldbox"><input inputMode="decimal" dir="ltr" value={r.qty} onChange={(e) => setRow(r.id, { qty: e.target.value })} aria-label="تعداد" /></span>
                <span className="fieldbox"><input inputMode="numeric" dir="ltr" value={r.price} onChange={(e) => setRow(r.id, { price: e.target.value })} aria-label="قیمت واحد" /></span>
                <strong className="itemsum">{tofa(Math.round(toQty(r.qty) * toInt(r.price)))}</strong>
                <button type="button" className="btnicon btnicon-danger" onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.id !== r.id) : rs))} aria-label="حذف ردیف"><LuTrash2 /></button>
              </div>
            ))}
            <button type="button" className="btnsecondary btnxs addrow" onClick={() => setRows((rs) => [...rs, newRow()])}><LuPlus /> افزودن ردیف</button>
          </div>
        </FormSection>

        <FormSection title="خریدار" hint="با انتخاب مشتری خودکار پر می‌شود">
          <FormFields fields={FIELDS} values={values} errors={errors} onChange={change} autoFocusFirst={false} />
        </FormSection>

        <FormSection title="مبالغ و توضیحات" hint="مبلغ نهایی را سرور محاسبه می‌کند">
          <FormFields fields={EXTRA} values={values} errors={errors} onChange={change} autoFocusFirst={false} />
          <div className="invoicetotal"><span>جمع کل</span><strong>{tofa(total)} تومان</strong></div>
        </FormSection>

        <div className="formbar">
          <button type="button" className="btnsecondary" onClick={() => navigate("/dashboard/finance")}>انصراف</button>
          <button type="button" className="btnsecondary" disabled={busy} onClick={() => save(true)}><LuSend /> ثبت و ارسال برای بررسی</button>
          <button type="submit" className="btnprimary" disabled={busy}><LuSave /> ثبت پیش‌نویس</button>
        </div>
      </form>
    </div>
  );
};

export default InvoiceForm;
