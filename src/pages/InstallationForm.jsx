import React, { useEffect, useRef, useState } from "react";
import { installDrafts } from "../services/installDrafts";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LuArrowRight, LuPlus, LuTrash2, LuSave } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import FormSection from "../component/ui/FormSection";
import { FormFields, initialValues, validateFields } from "../component/crud/FormFields";
import { useToast } from "../component/ToastContext";
import useCustomers from "../hooks/useCustomers";
import useInstallers from "../hooks/useInstallers";
import useProducts from "../hooks/useProducts";
import useApiList from "../hooks/useApiList";
import useApiItem from "../hooks/useApiItem";
import { api, apiErrorMessage } from "../services/apiService";
import { geo, useGeoVersion } from "../services/geo";
import { toQty } from "../utils/number";
import { tofa } from "../utils/format";

const newRow = (patch) => ({ id: Math.random().toString(36).slice(2), product_id: "", qty: "1", warranty_plan_id: "", ...patch });
const opts = (list, label) => list.map((x) => ({ value: x.id, label: label(x) }));

/**
 * ثبت پرونده نصب (/products/installations/new)؛ با QR روی سرور، بدون QR به‌صورت پیش‌نویس مرورگر.
 * ?invoice=ID اقلام و مشتری فاکتور را پر می‌کند.
 */
const InstallationForm = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  useGeoVersion();
  const { customers, error: customersError } = useCustomers();
  const { installers, error: installersError } = useInstallers();
  const { products, error: productsError } = useProducts();
  const { items: plans } = useApiList(api.warrantyPlans.list, { type: "installation", is_active: 1, per_page: 100 });
  const { item: invoice, error: invoiceError } = useApiItem(api.invoices.show, params.get("invoice"));

  const [values, setValues] = useState(() => initialValues([{ key: "installed_at", default: "today" }, ...["customer_id", "technician_id", "province_id", "city_id", "address", "invoice_number", "notes", "installation_warranty_plan_id"].map((key) => ({ key }))], { installation_warranty_plan_id: params.get("service") }));
  const [rows, setRows] = useState([newRow()]);
  // فقط کدهایی که قبلاً در بخش «کدهای QR» ساخته شده‌اند؛ اینجا کدی تولید نمی‌شود
  const { items: freeCodes, loading: loadingCodes, error: codesError } = useApiList(api.qrCodes.list, { status: "unused", per_page: 500 });
  const [qrCode, setQrCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [productPlans, setProductPlans] = useState({}); // product_id → پلن‌های گارانتی محصول
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const requested = useRef(new Set());

  const loadPlans = (pid) => {
    if (!pid || requested.current.has(pid)) return;
    requested.current.add(pid);
    api.products.show(pid)
      .then((p) => {
        const list = p.warrantyPlans.filter((w) => w.plan?.type !== "installation" && w.plan?.isActive !== false);
        setProductPlans((s) => ({ ...s, [pid]: list }));
        // گارانتی محصول خودکار انتخاب می‌شود تا از قلم نیفتد
        if (list.length) setRows((rs) => rs.map((r) => (r.product_id === String(pid) && !r.warranty_plan_id ? { ...r, warranty_plan_id: String(list[0].planId) } : r)));
      })
      .catch((err) => { requested.current.delete(pid); setFormError(apiErrorMessage(err)); });
  };

  const fillCustomer = (next, c) => Object.assign(next, { province_id: c?.provinceId ? String(c.provinceId) : "", city_id: c?.cityId ? String(c.cityId) : "", address: c?.address || "" });

  // پیش‌پر کردن از فاکتور (محصولات تکراری یکی می‌شوند؛ API محصول تکراری نمی‌پذیرد)
  useEffect(() => {
    if (!invoice) return;
    const qty = new Map();
    (invoice.items || []).filter((i) => i.product_id).forEach((i) => qty.set(String(i.product_id), (qty.get(String(i.product_id)) || 0) + Number(i.quantity)));
    if (qty.size) setRows([...qty].map(([product_id, q]) => newRow({ product_id, qty: String(q) })));
    qty.forEach((_, pid) => loadPlans(pid));
    setValues((s) => ({ ...s, customer_id: String(invoice.customer_id), invoice_number: invoice.invoice_number, address: s.address || invoice.buyer?.address || "" }));
  }, [invoice]);

  // استان و شهر مشتریِ فاکتور بعد از رسیدن فهرست مشتریان
  useEffect(() => {
    if (!invoice) return;
    const c = customers.find((x) => x.id === invoice.customer_id);
    if (c) setValues((s) => ({ ...fillCustomer({ ...s }, c), address: c.address || s.address }));
  }, [invoice, customers]);

  const FIELDS = [
    { key: "customer_id", label: "مشتری", type: "select", required: true, options: opts(customers, (c) => `${c.name} — ${c.phone}`) },
    { key: "technician_id", label: "نصاب", type: "select", required: true, options: installers.filter((i) => i.status === "active").map((i) => ({ value: i.userId, label: i.name })) },
    { key: "installed_at", label: "تاریخ نصب", type: "date", required: true },
    { key: "invoice_number", label: "شماره فاکتور", type: "text", maxLen: 60, dir: "ltr" },
    { key: "province_id", label: "استان", type: "select", required: true, options: geo.provinces() },
    { key: "city_id", label: "شهر", type: "select", required: true, options: geo.cities(values.province_id), placeholder: values.province_id ? "انتخاب کنید" : "ابتدا استان را انتخاب کنید", readOnly: !values.province_id },
    { key: "address", label: "نشانی محل نصب", type: "textarea", required: true, maxLen: 500, span: 2 },
    { key: "notes", label: "یادداشت", type: "textarea", maxLen: 5000, span: 2 },
  ];

  const SERVICE_FIELDS = [
    { key: "installation_warranty_plan_id", label: "پلن سرویس دوره‌ای", type: "select", placeholder: "بدون سرویس دوره‌ای", span: 2, options: opts(plans, (p) => `${p.name} — ${p.checkupIntervalMonths ? `هر ${tofa(p.checkupIntervalMonths)} ماه، ` : ""}تا ${tofa(p.durationMonths)} ماه`) },
  ];

  const change = (k, v) => {
    setValues((s) => {
      const next = { ...s, [k]: v };
      if (k === "customer_id") fillCustomer(next, customers.find((c) => String(c.id) === v));
      if (k === "province_id") next.city_id = "";
      return next;
    });
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const setRow = (rid, patch) => setRows((rs) => rs.map((r) => (r.id === rid ? { ...r, ...patch } : r)));

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateFields(FIELDS, values);
    const filled = rows.filter((r) => r.product_id);
    let itemsError = "";
    if (!filled.length) itemsError = "حداقل یک محصول انتخاب کنید.";
    else if (filled.length > 30) itemsError = "هر پرونده حداکثر ۳۰ محصول دارد.";
    else if (new Set(filled.map((r) => r.product_id)).size !== filled.length) itemsError = "هر محصول فقط یک‌بار ثبت شود؛ تعداد را زیاد کنید.";
    else if (filled.some((r) => !toQty(r.qty))) itemsError = "تعداد هر ردیف باید بیشتر از صفر باشد.";
    setErrors(errs);
    setFormError(itemsError);
    if (Object.keys(errs).length || itemsError) return;

    const body = {
      customer_id: Number(values.customer_id),
      technician_id: Number(values.technician_id),
      installed_at: values.installed_at,
      province_id: Number(values.province_id),
      city_id: Number(values.city_id),
      address: values.address.trim(),
      invoice_number: values.invoice_number || null,
      notes: values.notes || null,
      installation_warranty_plan_id: values.installation_warranty_plan_id ? Number(values.installation_warranty_plan_id) : null,
      items: filled.map((r) => ({ product_id: Number(r.product_id), quantity: toQty(r.qty), warranty_plan_id: r.warranty_plan_id ? Number(r.warranty_plan_id) : null })),
    };
    setBusy(true);
    try {
      if (qrCode) {
        const row = await api.installations.create({ ...body, qr_code: qrCode });
        toast.success("پرونده ثبت و QR به آن وصل شد");
        navigate(`/dashboard/products/installations/${row.id}`, { replace: true });
        return;
      }
      installDrafts.add({
        customerName: customers.find((c) => String(c.id) === values.customer_id)?.name || "—",
        products: filled.map((r) => products.find((p) => String(p.id) === r.product_id)?.name || r.product_id).join("، "),
        serviceName: plans.find((p) => String(p.id) === values.installation_warranty_plan_id)?.name || "",
        body,
      });
      toast.success("پرونده ذخیره شد؛ برای ثبت نهایی QR را به آن وصل کنید");
      navigate("/dashboard/products/installations", { replace: true });
    } catch (err) {
      setFormError(apiErrorMessage(err));
      setBusy(false);
    }
  };

  const loadError = customersError || installersError || productsError || invoiceError;

  return (
    <div className="modulepage">
      <PageHeader
        title="ثبت پرونده نصب"
        subtitle="محصولات نصب‌شده، محل نصب، گارانتی و سرویس دوره‌ای؛ کد QR آن از کدهای ساخته‌شده انتخاب می‌شود"
        actions={<button type="button" className="btnsecondary" onClick={() => navigate(-1)}><LuArrowRight /> بازگشت</button>}
      />
      <form className="formcard formcard-flush" onSubmit={submit} noValidate>
        {(formError || loadError) && <p className="formerror formerror-inline" role="alert">{formError || loadError}</p>}

        <FormSection title="محصولات نصب‌شده" hint="گارانتی هر محصول از پلن‌های همان محصول">
          <div className="itemrows">
            {rows.map((r) => (
              <div key={r.id} className="itemrow itemrow-install">
                <span className="fieldbox">
                  <select value={r.product_id} onChange={(e) => { const pid = e.target.value; setRow(r.id, { product_id: pid, warranty_plan_id: String(productPlans[pid]?.[0]?.planId || "") }); loadPlans(pid); }} aria-label="محصول">
                    <option value="">انتخاب محصول</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </span>
                <span className="fieldbox"><input inputMode="decimal" dir="ltr" value={r.qty} onChange={(e) => setRow(r.id, { qty: e.target.value })} aria-label="تعداد" /></span>
                <span className="fieldbox">
                  <select value={r.warranty_plan_id} onChange={(e) => setRow(r.id, { warranty_plan_id: e.target.value })} aria-label="گارانتی محصول" disabled={!r.product_id}>
                    <option value="">بدون گارانتی محصول</option>
                    {(productPlans[r.product_id] || []).map((w) => <option key={w.planId} value={w.planId}>{w.plan?.name || `پلن ${w.planId}`}{w.priceValue ? (w.priceType === "percent" ? ` (${tofa(w.priceValue)}٪)` : ` (${tofa(w.priceValue)} تومان)`) : " (رایگان)"}</option>)}
                  </select>
                </span>
                <button type="button" className="btnicon btnicon-danger" onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.id !== r.id) : rs))} aria-label="حذف ردیف"><LuTrash2 /></button>
              </div>
            ))}
            <button type="button" className="btnsecondary btnxs addrow" onClick={() => setRows((rs) => [...rs, newRow()])}><LuPlus /> افزودن محصول</button>
          </div>
        </FormSection>

        <FormSection title="مشتری و محل نصب" hint="آدرس از پروفایل مشتری پر می‌شود">
          <FormFields fields={FIELDS} values={values} errors={errors} onChange={change} autoFocusFirst={false} />
        </FormSection>

        <FormSection title="سرویس دوره‌ای" hint="نوبت‌ها از تاریخ نصب ساخته می‌شوند؛ فقط همین‌جا هنگام ثبت قابل انتخاب است">
          <FormFields fields={SERVICE_FIELDS} values={values} errors={errors} onChange={change} autoFocusFirst={false} />
        </FormSection>

        <FormSection title="اتصال QR" hint="کدها در بخش «کدهای QR» ساخته می‌شوند؛ اگر الان وصل نکنید، بعداً از فهرست پرونده‌ها وصل کنید">
          <span className="fieldbox">
            <select value={qrCode} onChange={(e) => setQrCode(e.target.value)} aria-label="کد QR">
              <option value="">{loadingCodes ? "در حال دریافت کدها..." : "بدون QR (بعداً وصل می‌شود)"}</option>
              {freeCodes.map((q) => <option key={q.id} value={q.code}>{q.code}{q.batch_label ? ` (${q.batch_label})` : ""}</option>)}
            </select>
          </span>
          {codesError && <p className="formerror" role="alert">{codesError}</p>}
          {!loadingCodes && !codesError && !freeCodes.length && <p className="muted">کد آزادی وجود ندارد. <Link className="textlink" to="/dashboard/products/qr">ساخت کد در بخش QR</Link></p>}
        </FormSection>

        <div className="formbar">
          <button type="button" className="btnsecondary" onClick={() => navigate("/dashboard/products/installations")}>انصراف</button>
          <button type="submit" className="btnprimary" disabled={busy}><LuSave /> {busy ? "لطفاً صبر کنید..." : "ثبت پرونده"}</button>
        </div>
      </form>
    </div>
  );
};

export default InstallationForm;
