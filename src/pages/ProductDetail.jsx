import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { LuArrowRight, LuPencil, LuUpload, LuTrash2, LuChevronRight, LuChevronLeft, LuImage, LuShieldCheck } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import Panel from "../component/ui/Panel";
import InfoGrid from "../component/ui/InfoGrid";
import Modal from "../component/crud/Modal";
import FormDialog from "../component/crud/FormDialog";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import Badge from "../component/table/Badge";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useCategories from "../hooks/useCategories";
import { api, apiErrorMessage, PRODUCT_UNITS, PRICE_TYPES, WARRANTY_TYPES, specsToText } from "../services/apiService";
import { logActivity } from "../services/actions";
import { productFields, productToRow, productPayload, stockState, STOCK_STATE } from "./productForm";
import { fmtDateTime, tofa } from "../utils/format";

const MAX_IMAGES = 8;
const MAX_IMAGE_KB = 5120;
const IMAGE_TYPES = "image/jpeg,image/png,image/webp";

// ویرایش پلن‌های گارانتی محصول (PUT جایگزین کامل لیست است)
function WarrantyDialog({ product, onSave, onClose }) {
  const [plans, setPlans] = useState({ items: [], loading: true, error: "" });
  const [sel, setSel] = useState(() => Object.fromEntries(product.warrantyPlans.map((w) => [w.planId, { priceType: w.priceType, priceValue: String(w.priceValue) }])));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    api.warrantyPlans
      .list({ type: "product", is_active: 1, per_page: 100 })
      .then((r) => alive && setPlans({ items: r.items, loading: false, error: "" }))
      .catch((e) => alive && setPlans({ items: [], loading: false, error: apiErrorMessage(e) }));
    return () => { alive = false; };
  }, []);

  // پلن‌های فعلی که دیگر فعال نیستند هم نشان داده می‌شوند تا ناخواسته حذف نشوند
  const shown = useMemo(() => {
    const ids = new Set(plans.items.map((p) => p.id));
    const extra = product.warrantyPlans.filter((w) => w.plan && !ids.has(w.planId)).map((w) => w.plan);
    return [...plans.items, ...extra];
  }, [plans.items, product.warrantyPlans]);

  const toggle = (id) => setSel((s) => {
    const next = { ...s };
    if (next[id]) delete next[id];
    else next[id] = { priceType: "fixed", priceValue: "0" };
    return next;
  });
  const patch = (id, p) => setSel((s) => ({ ...s, [id]: { ...s[id], ...p } }));

  const save = async () => {
    const items = Object.entries(sel).map(([id, v]) => ({ warranty_plan_id: Number(id), price_type: v.priceType, price_value: Number(v.priceValue) || 0 }));
    const bad = items.find((i) => i.price_type === "percent" && (i.price_value < 1 || i.price_value > 100));
    if (bad) { setError("درصد باید بین ۱ تا ۱۰۰ باشد."); return; }
    setBusy(true);
    setError("");
    try { await onSave(items); } catch (e) { setError(apiErrorMessage(e, "ذخیره انجام نشد.")); setBusy(false); }
  };

  return (
    <Modal title="پلن‌های گارانتی محصول" onClose={onClose} size="md">
      <div className="modalform">
        {plans.error && <p className="formerror" role="alert">{plans.error}</p>}
        {error && <p className="formerror" role="alert">{error}</p>}
        {plans.loading ? <p className="muted">در حال بارگذاری...</p> : shown.length === 0 ? (
          <p className="muted">پلن گارانتی فعالی ثبت نشده است. ابتدا از بخش «پلن‌های گارانتی» پلن بسازید.</p>
        ) : (
          <ul className="planpick">
            {shown.map((p) => {
              const on = !!sel[p.id];
              return (
                <li key={p.id} className={on ? "planpick-on" : ""}>
                  <label className="planpick-head">
                    <input type="checkbox" checked={on} onChange={() => toggle(p.id)} />
                    <span><strong>{p.name}</strong> <span className="muted">• {tofa(p.durationMonths)} ماه{!p.isActive ? " • غیرفعال" : ""}</span></span>
                  </label>
                  {on && (
                    <div className="planpick-price">
                      <span className="fieldbox">
                        <select value={sel[p.id].priceType} onChange={(e) => patch(p.id, { priceType: e.target.value })} aria-label="نوع قیمت">
                          {Object.entries(PRICE_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                        </select>
                      </span>
                      <span className="fieldbox">
                        <input inputMode="numeric" dir="ltr" value={sel[p.id].priceValue} onChange={(e) => patch(p.id, { priceValue: e.target.value.replace(/\D/g, "") })} aria-label="مقدار" />
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <footer className="modalfoot">
          <button type="button" className="btnsecondary" onClick={onClose}>انصراف</button>
          <button type="button" className="btnprimary" onClick={save} disabled={busy || plans.loading}>{busy ? "لطفاً صبر کنید..." : "ذخیره"}</button>
        </footer>
      </div>
    </Modal>
  );
}

/** جزئیات محصول: اطلاعات، تصاویر (آپلود، ترتیب، حذف) و پلن‌های گارانتی. */
const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { has } = usePermissions();
  const canUpdate = has("products.update");
  const { flat: cats } = useCategories();
  const fileRef = useRef(null);

  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null); // edit | warranty | { type: "image", image }
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError("");
    return api.products.show(id).then(setProduct).catch((e) => setError(apiErrorMessage(e)));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const categoryOptions = useMemo(() => cats.filter((c) => c.isActive || c.id === product?.categoryId).map((c) => ({ value: String(c.id), label: c.path })), [cats, product?.categoryId]);

  if (error) {
    return (
      <div className="modulepage">
        <PageHeader title="محصول پیدا نشد" subtitle={error} />
        <button type="button" className="btnsecondary" onClick={() => navigate(-1)}><LuArrowRight /> بازگشت</button>
      </div>
    );
  }
  if (!product) return <div className="modulepage"><PageHeader title="در حال بارگذاری..." /></div>;

  const images = [...product.images].sort((a, b) => a.order - b.order);
  const guard = async (fn, okMsg) => {
    setBusy(true);
    try { await fn(); if (okMsg) toast.success(okMsg); await load(); } catch (e) { toast.error(apiErrorMessage(e)); } finally { setBusy(false); }
  };

  const upload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMAGE_KB * 1024) { toast.error("حجم تصویر نباید بیشتر از ۵ مگابایت باشد."); return; }
    guard(async () => { await api.products.uploadImage(product.id, file); logActivity("update", "افزودن تصویر محصول", product.name); }, "تصویر بارگذاری شد");
  };

  const move = (index, dir) => {
    const ids = images.map((i) => i.id);
    const to = index + dir;
    if (to < 0 || to >= ids.length) return;
    [ids[index], ids[to]] = [ids[to], ids[index]];
    guard(() => api.products.reorderImages(product.id, ids), "ترتیب تصاویر ذخیره شد");
  };

  const st = STOCK_STATE[stockState(product.stock)];
  const specs = specsToText(product.specs);

  return (
    <div className="modulepage">
      <PageHeader
        title={product.name}
        subtitle={`${product.categoryName || "بدون دسته"}${product.sku ? ` • ${product.sku}` : ""}`}
        actions={
          <>
            <Badge tone={product.isActive ? "success" : "slate"}>{product.isActive ? "فعال" : "غیرفعال"}</Badge>
            {canUpdate && <button type="button" className="btnsecondary" onClick={() => setDialog("edit")}><LuPencil /> ویرایش</button>}
            <button type="button" className="btnsecondary" onClick={() => navigate("/dashboard/products")}><LuArrowRight /> بازگشت</button>
          </>
        }
      />

      <div className="twocol">
        <Panel title="اطلاعات محصول">
          <InfoGrid
            items={[
              ["قیمت", `${tofa(product.price)} تومان`],
              ["واحد", PRODUCT_UNITS[product.unit] || product.unit],
              ["موجودی", <span key="s">{tofa(product.stock)} <Badge tone={st.tone}>{st.label}</Badge></span>],
              ["slug", <span dir="ltr" key="sl">{product.slug}</span>],
              ["توضیحات", product.description || null],
              ["آخرین ویرایش", product.updatedAt ? fmtDateTime(product.updatedAt) : null],
            ]}
          />
          {specs && (
            <>
              <h3 className="panelsub">مشخصات فنی</h3>
              <ul className="speclist">{specs.split("\n").map((l) => <li key={l}>{l}</li>)}</ul>
            </>
          )}
        </Panel>

        <Panel
          title="پلن‌های گارانتی"
          hint="پلن‌هایی که هنگام فروش این محصول قابل انتخاب‌اند"
          actions={canUpdate && <button type="button" className="btnsecondary btnxs" onClick={() => setDialog("warranty")}><LuShieldCheck /> ویرایش پلن‌ها</button>}
        >
          {product.warrantyPlans.length === 0 ? (
            <p className="muted">پلنی به این محصول وصل نشده است.</p>
          ) : (
            <ul className="planlist">
              {product.warrantyPlans.map((w) => (
                <li key={w.planId}>
                  <span>
                    <strong>{w.plan?.name || `پلن ${w.planId}`}</strong>
                    <span className="muted"> • {w.plan ? `${WARRANTY_TYPES[w.plan.type] || ""} ${tofa(w.plan.durationMonths)} ماه` : ""}</span>
                  </span>
                  <Badge tone="info">{w.priceType === "percent" ? `${tofa(w.priceValue)}٪ قیمت محصول` : `${tofa(w.priceValue)} تومان`}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        title={`تصاویر محصول (${tofa(images.length)} از ${tofa(MAX_IMAGES)})`}
        hint="تصویر اول، تصویر اصلی محصول است؛ JPEG، PNG یا WebP تا ۵ مگابایت"
        actions={canUpdate && (
          <>
            <input ref={fileRef} type="file" accept={IMAGE_TYPES} hidden onChange={upload} />
            <button type="button" className="btnprimary btnxs" disabled={busy || images.length >= MAX_IMAGES} onClick={() => fileRef.current?.click()}><LuUpload /> افزودن تصویر</button>
          </>
        )}
      >
        {images.length === 0 ? (
          <p className="muted imgempty"><LuImage /> هنوز تصویری بارگذاری نشده است.</p>
        ) : (
          <ul className="imagegrid">
            {images.map((img, i) => (
              <li key={img.id} className="imagecard">
                <a href={img.url} target="_blank" rel="noreferrer"><img src={img.thumb} alt={`${product.name} - تصویر ${tofa(i + 1)}`} loading="lazy" /></a>
                {i === 0 && <span className="imagemain">اصلی</span>}
                {canUpdate && (
                  <div className="imagebar">
                    <button type="button" className="btnicon" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label="جابه‌جایی به ابتدا"><LuChevronRight /></button>
                    <button type="button" className="btnicon" disabled={busy || i === images.length - 1} onClick={() => move(i, 1)} aria-label="جابه‌جایی به انتها"><LuChevronLeft /></button>
                    <button type="button" className="btnicon btnicon-danger" disabled={busy} onClick={() => setDialog({ type: "image", image: img })} aria-label="حذف تصویر"><LuTrash2 /></button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {dialog === "edit" && (
        <FormDialog
          title="ویرایش محصول"
          fields={productFields(categoryOptions)}
          row={productToRow(product)}
          size="md"
          onSubmit={async (v) => {
            await api.products.update(product.id, productPayload(v));
            logActivity("update", "ویرایش محصول", v.name);
            toast.success("تغییرات ذخیره شد");
            setDialog(null);
            await load();
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "warranty" && (
        <WarrantyDialog
          product={product}
          onSave={async (items) => {
            await api.products.setWarrantyPlans(product.id, items);
            logActivity("update", "ویرایش گارانتی محصول", product.name);
            toast.success("پلن‌های گارانتی ذخیره شد");
            setDialog(null);
            await load();
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "image" && (
        <ConfirmDialog
          title="حذف تصویر"
          message="این تصویر برای همیشه حذف شود؟"
          onConfirm={async () => {
            await api.products.deleteImage(product.id, dialog.image.id);
            toast.success("تصویر حذف شد");
            await load();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

export default ProductDetail;
