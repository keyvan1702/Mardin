import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LuPencil, LuTrash2, LuImage } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import SearchBox from "../component/ui/SearchBox";
import FilterTabs from "../component/ui/FilterTabs";
import AddAction from "../component/ui/AddAction";
import Pager from "../component/ui/Pager";
import FormDialog from "../component/crud/FormDialog";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useApiList from "../hooks/useApiList";
import useDebounced from "../hooks/useDebounced";
import useCategories from "../hooks/useCategories";
import useProductWarranties from "../hooks/useProductWarranties";
import PlanChips from "../component/ui/PlanChips";
import { api, PRODUCT_UNITS } from "../services/apiService";
import { logActivity } from "../services/actions";
import { productFields, productToRow, productPayload, stockState, STOCK_STATE } from "./productForm";
import { tofa } from "../utils/format";

const PER_PAGE = 20;

/** فهرست محصولات از /admin/products با فیلتر، جستجو و صفحه‌بندی سمت سرور. */
const ProductsList = () => {
  const toast = useToast();
  const { has } = usePermissions();
  const canCreate = has("products.create");
  const canEdit = has("products.update");
  const canDelete = has("products.delete");
  const { flat: cats } = useCategories();

  const [query, setQuery] = useState("");
  const search = useDebounced(query.trim());
  const [tab, setTab] = useState("all"); // all | active | inactive | out
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type: create | edit | delete, product? }

  const params = {
    search, page, per_page: PER_PAGE,
    category_id: categoryId,
    is_active: tab === "active" ? 1 : tab === "inactive" ? 0 : "",
    in_stock: tab === "out" ? 0 : "",
  };
  const { items: rows, meta, loading, error, reload } = useApiList(api.products.list, params);

  const { plans } = useProductWarranties(rows.map((p) => p.id));
  const categoryOptions = useMemo(() => cats.filter((c) => c.isActive).map((c) => ({ value: String(c.id), label: c.path })), [cats]);
  const fields = useMemo(() => productFields(categoryOptions), [categoryOptions]);
  const change = (fn) => (v) => { fn(v); setPage(1); };

  const columns = [
    {
      key: "name", header: "محصول",
      render: (p) => (
        <Link to={`/dashboard/products/${p.id}`} className="personlink">
          <span className="prodcell">
            {p.firstImage ? <img className="prodthumb" src={p.firstImage} alt="" loading="lazy" /> : <span className="prodthumb prodthumb-empty"><LuImage /></span>}
            <span className="stackcell">
              <strong>{p.name}</strong>
              {p.sku && <span className="stackcellsub" dir="ltr">{p.sku}</span>}
            </span>
          </span>
        </Link>
      ),
    },
    { key: "category", header: "دسته", render: (p) => p.categoryName || <span className="muted">—</span> },
    { key: "price", header: "قیمت", render: (p) => `${tofa(p.price)} تومان` },
    { key: "warranty", header: "گارانتی", render: (p) => <PlanChips plans={plans[p.id]} /> },
    { key: "stock", header: "موجودی", render: (p) => `${tofa(p.stock)} ${PRODUCT_UNITS[p.unit] || ""}` },
    {
      key: "status", header: "وضعیت",
      render: (p) => (
        <span className="badgerow">
          <Badge tone={STOCK_STATE[stockState(p.stock)].tone}>{STOCK_STATE[stockState(p.stock)].label}</Badge>
          {!p.isActive && <Badge tone="slate">غیرفعال</Badge>}
        </span>
      ),
    },
    {
      key: "actions", header: "", className: "colactions",
      render: (p) => (
        <div className="table-actions">
          {canEdit && <button type="button" className="btnicon" title="ویرایش" aria-label={`ویرایش ${p.name}`} onClick={() => setDialog({ type: "edit", product: p })}><LuPencil /></button>}
          {canDelete && <button type="button" className="btnicon btnicon-danger" title="حذف" aria-label={`حذف ${p.name}`} onClick={() => setDialog({ type: "delete", product: p })}><LuTrash2 /></button>}
        </div>
      ),
    },
  ];

  const done = (msg) => { toast.success(msg); setDialog(null); reload(); };
  const total = meta?.total;

  return (
    <div className="modulepage">
      <PageHeader
        title="فهرست محصولات"
        subtitle="قیمت، موجودی، تصاویر و گارانتی محصولات"
        actions={canCreate ? <AddAction onClick={() => setDialog({ type: "create" })}>محصول جدید</AddAction> : null}
      />

      <div className="toolbar">
        <FilterTabs value={tab} onChange={change(setTab)} options={[["all", "همه"], ["active", "فعال"], ["inactive", "غیرفعال"], ["out", "ناموجود"]]} />
        <span className="fieldbox toolbarselect">
          <select value={categoryId} onChange={(e) => change(setCategoryId)(e.target.value)} aria-label="فیلتر دسته‌بندی">
            <option value="">همه‌ی دسته‌ها</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.path}</option>)}
          </select>
        </span>
        <SearchBox value={query} onChange={change(setQuery)} placeholder="جستجوی نام، slug یا SKU..." />
      </div>

      {error && (
        <div className="errorbanner" role="alert">
          <span>{error}</span>
          <button type="button" className="btnghost" onClick={reload}>تلاش دوباره</button>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={rows}
        empty={loading ? "در حال بارگذاری..." : "محصولی پیدا نشد."}
        footer={loading ? "در حال دریافت اطلاعات..." : `${tofa(total ?? rows.length)} محصول`}
      />
      <Pager page={page} lastPage={meta?.lastPage || 1} onChange={setPage} />

      {dialog?.type === "create" && (
        <FormDialog
          title="محصول جدید"
          fields={fields}
          row={{}}
          size="md"
          onSubmit={async (v) => {
            await api.products.create(productPayload(v));
            logActivity("create", "ثبت محصول", v.name);
            setPage(1);
            done("محصول اضافه شد؛ تصاویر و گارانتی را از صفحه‌ی محصول اضافه کنید");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "edit" && (
        <FormDialog
          title="ویرایش محصول"
          fields={fields}
          row={productToRow(dialog.product)}
          size="md"
          onSubmit={async (v) => {
            await api.products.update(dialog.product.id, productPayload(v));
            logActivity("update", "ویرایش محصول", v.name);
            done("تغییرات ذخیره شد");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          title="حذف محصول"
          message={`«${dialog.product.name}» حذف شود؟ (تصاویر و پیوند گارانتی آن نگه داشته می‌شود.)`}
          onConfirm={async () => {
            await api.products.destroy(dialog.product.id);
            logActivity("delete", "حذف محصول", dialog.product.name);
            toast.success("محصول حذف شد");
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

export default ProductsList;
