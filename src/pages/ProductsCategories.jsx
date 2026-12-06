import React, { useMemo, useState } from "react";
import { LuPencil, LuTrash2 } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import SearchBox from "../component/ui/SearchBox";
import FilterTabs from "../component/ui/FilterTabs";
import AddAction from "../component/ui/AddAction";
import FormDialog from "../component/crud/FormDialog";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useCategories, { MAX_CATEGORY_DEPTH } from "../hooks/useCategories";
import { api } from "../services/apiService";
import { logActivity } from "../services/actions";
import { norm, tofa } from "../utils/format";
import { slugify } from "../utils/slug";

// شناسه‌ی دسته و همه‌ی زیرمجموعه‌هایش (نمی‌تواند والد خودش باشد)
const subtreeIds = (cat) => [cat.id, ...(cat.children || []).flatMap(subtreeIds)];

/**
 * دسته‌بندی محصولات از /admin/categories (درخت تا ۳ سطح).
 * حذف فقط وقتی ممکن است که دسته زیردسته و محصول نداشته باشد (خطای ۴۰۹ از سرور).
 */
const ProductsCategories = () => {
  const toast = useToast();
  const { has } = usePermissions();
  const { tree, flat, loading, error, reload } = useCategories();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");
  const [dialog, setDialog] = useState(null); // { type: create | edit | delete, cat? }

  const rows = useMemo(() => {
    const q = norm(query.trim());
    return flat.filter((c) => (tab === "all" || (tab === "active" ? c.isActive : !c.isActive)) && (!q || norm(c.name).includes(q) || norm(c.slug).includes(q)));
  }, [flat, query, tab]);

  const canCreate = has("categories.create");
  const canEdit = has("categories.update");
  const canDelete = has("categories.delete");

  const columns = [
    {
      key: "name", header: "نام دسته",
      render: (c) => (
        <span className="catcell" style={{ paddingInlineStart: `${(c.depth - 1) * 20}px` }}>
          {c.depth > 1 && <span className="catbranch" aria-hidden="true">└</span>}
          <strong>{c.name}</strong>
        </span>
      ),
    },
    { key: "slug", header: "شناسه (slug)", render: (c) => <span dir="ltr" className="muted">{c.slug}</span> },
    { key: "sort", header: "ترتیب", render: (c) => tofa(c.sortOrder) },
    { key: "children", header: "زیردسته", render: (c) => tofa(c.children.length) },
    { key: "status", header: "وضعیت", render: (c) => <Badge tone={c.isActive ? "success" : "slate"}>{c.isActive ? "فعال" : "غیرفعال"}</Badge> },
    {
      key: "actions", header: "", className: "colactions",
      render: (c) => (
        <div className="table-actions">
          {canEdit && <button type="button" className="btnicon" title="ویرایش" aria-label={`ویرایش ${c.name}`} onClick={() => setDialog({ type: "edit", cat: c })}><LuPencil /></button>}
          {canDelete && <button type="button" className="btnicon btnicon-danger" title="حذف" aria-label={`حذف ${c.name}`} onClick={() => setDialog({ type: "delete", cat: c })}><LuTrash2 /></button>}
        </div>
      ),
    },
  ];

  // والدهای مجاز: نه خودش/زیرمجموعه‌اش، و عمق نهایی از ۳ سطح بیشتر نشود
  const fields = (editing) => {
    const blocked = editing ? new Set(subtreeIds(editing)) : new Set();
    const options = flat
      .filter((c) => !blocked.has(c.id) && c.depth < MAX_CATEGORY_DEPTH)
      .map((c) => ({ value: String(c.id), label: c.path }));
    return [
      { key: "name", label: "نام دسته‌بندی", type: "text", required: true, maxLen: 150, span: 2 },
      { key: "parent_id", label: "دسته‌ی والد", type: "select", options, placeholder: "بدون والد (دسته‌ی اصلی)", span: 2 },
      { key: "slug", label: "شناسه (slug)", type: "text", dir: "ltr", hint: "حروف لاتین یا فارسی، عدد و خط‌تیره؛ خالی بماند از نام ساخته می‌شود", maxLen: 150 },
      { key: "sort_order", label: "ترتیب نمایش", type: "number", default: "0" },
      { key: "is_active", label: "فعال", type: "switch", default: true },
    ];
  };

  const payload = (v) => ({
    name: v.name,
    slug: v.slug || slugify(v.name),
    parent_id: v.parent_id ? Number(v.parent_id) : null,
    sort_order: Number(v.sort_order) || 0,
    is_active: !!v.is_active,
  });

  const done = (msg) => { toast.success(msg); setDialog(null); reload(); };

  return (
    <div className="modulepage">
      <PageHeader
        title="دسته‌بندی محصولات"
        subtitle="محصولات را در دسته و زیردسته (تا ۳ سطح) سازمان‌دهی کنید"
        actions={canCreate ? <AddAction onClick={() => setDialog({ type: "create" })}>دسته جدید</AddAction> : null}
      />

      <div className="toolbar">
        <FilterTabs value={tab} onChange={setTab} options={[["all", "همه", flat.length], ["active", "فعال", flat.filter((c) => c.isActive).length], ["inactive", "غیرفعال", flat.filter((c) => !c.isActive).length]]} />
        <SearchBox value={query} onChange={setQuery} placeholder="جستجوی نام یا slug..." />
      </div>

      {error && (
        <div className="errorbanner" role="alert">
          <span>{error}</span>
          <button type="button" className="btnghost" onClick={reload}>تلاش دوباره</button>
        </div>
      )}

      <DataTable columns={columns} rows={rows} empty={loading ? "در حال بارگذاری..." : "دسته‌ای پیدا نشد."} footer={`${tofa(rows.length)} دسته${tree.length ? ` • ${tofa(tree.length)} دسته‌ی اصلی` : ""}`} />

      {dialog?.type === "create" && (
        <FormDialog
          title="دسته‌ی جدید"
          fields={fields(null)}
          row={{}}
          size="sm"
          onSubmit={async (v) => {
            await api.categories.create(payload(v));
            logActivity("create", "ثبت دسته‌بندی", v.name);
            done("دسته‌بندی اضافه شد");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "edit" && (
        <FormDialog
          title="ویرایش دسته‌بندی"
          fields={fields(dialog.cat)}
          row={{ name: dialog.cat.name, slug: dialog.cat.slug, parent_id: dialog.cat.parentId ?? "", sort_order: dialog.cat.sortOrder, is_active: dialog.cat.isActive }}
          size="sm"
          onSubmit={async (v) => {
            await api.categories.update(dialog.cat.id, payload(v));
            logActivity("update", "ویرایش دسته‌بندی", v.name);
            done("تغییرات ذخیره شد");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          title="حذف دسته‌بندی"
          message={`دسته‌ی «${dialog.cat.name}» حذف شود؟ (فقط دسته‌ای که زیردسته و محصول ندارد حذف می‌شود.)`}
          onConfirm={async () => {
            await api.categories.destroy(dialog.cat.id);
            logActivity("delete", "حذف دسته‌بندی", dialog.cat.name);
            toast.success("دسته‌بندی حذف شد");
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

export default ProductsCategories;
