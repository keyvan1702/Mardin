import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LuBadgeCheck, LuTriangleAlert, LuShieldOff } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import StatStrip from "../component/ui/StatStrip";
import SearchBox from "../component/ui/SearchBox";
import FilterTabs from "../component/ui/FilterTabs";
import Person from "../component/ui/Person";
import DataTable from "../component/table/DataTable";
import Badge from "../component/table/Badge";
import useInstallations from "../hooks/useInstallations";
import useProducts from "../hooks/useProducts";
import useProductWarranties from "../hooks/useProductWarranties";
import PlanChips from "../component/ui/PlanChips";
import { WARRANTY_STATUS, productWarranties } from "../utils/warranty";
import { fmtDate, norm, tofa } from "../utils/format";

// گارانتی محصول‌های همه‌ی پرونده‌های نصب (/admin/installations)
// گارانتی‌ای که روی خود محصول تعریف شده (پیش از نصب)
function CatalogWarranties() {
  const { products, loading, error } = useProducts();
  const { plans, loading: loadingPlans, error: plansError } = useProductWarranties(products.map((p) => p.id));
  const rows = products.filter((p) => plans[p.id]?.length);
  return (
    <>
      {(error || plansError) && <div className="errorbanner" role="alert"><span>{error || plansError}</span></div>}
      <DataTable
        rows={rows}
        empty={loading || loadingPlans ? "در حال دریافت..." : "هنوز به هیچ محصولی گارانتی وصل نشده است."}
        footer={`${tofa(rows.length)} محصول دارای گارانتی`}
        columns={[
          { key: "name", header: "محصول", render: (p) => <Link to={`/dashboard/products/${p.id}`} className="textlink">{p.name}</Link> },
          { key: "plans", header: "گارانتی محصول", render: (p) => <PlanChips plans={plans[p.id]} /> },
        ]}
      />
    </>
  );
}

const WarrantiesList = () => {
  const [view, setView] = useState("products");
  const { items: installations, loading, error } = useInstallations();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");

  const items = useMemo(() => productWarranties(installations).sort((a, b) => a.w.days - b.w.days), [installations]);

  const q = norm(query.trim());
  const rows = items.filter((i) => (tab === "all" || i.w.status === tab) && (!q || norm(i.product).includes(q) || norm(i.customer).includes(q)));
  const n = (s) => items.filter((i) => i.w.status === s).length;

  const columns = [
    { key: "customer", header: "مشتری و محصول", render: (r) => <Person name={r.customer} sub={r.product} /> },
    { key: "installedAt", header: "تاریخ نصب", render: (r) => fmtDate(r.installedAt) },
    { key: "end", header: "پایان گارانتی", render: (r) => fmtDate(r.w.end) },
    { key: "days", header: "باقی‌مانده", render: (r) => (r.w.days >= 0 ? `${tofa(r.w.days)} روز` : <span className="muted">پایان‌یافته</span>) },
    { key: "status", header: "وضعیت", render: (r) => <Badge tone={WARRANTY_STATUS[r.w.status].tone}>{WARRANTY_STATUS[r.w.status].label}</Badge> },
    { key: "open", header: "", className: "colactions", render: (r) => <Link to={`/dashboard/products/installations/${r.installationId}`} className="btnsecondary btnxs">پرونده</Link> },
  ];

  return (
    <div className="modulepage">
      <PageHeader title="گارانتی محصولات" subtitle="گارانتی تعریف‌شده روی محصولات و وضعیت گارانتی نصب‌شده‌ها" />
      <FilterTabs value={view} onChange={setView} options={[["products", "روی محصولات"], ["installed", "نصب‌شده‌ها"]]} />
      {view === "products" ? <CatalogWarranties /> : (
      <>
      {error && <div className="errorbanner" role="alert"><span>{error}</span></div>}
      <StatStrip
        items={[
          { label: "گارانتی فعال", value: n("active"), icon: LuBadgeCheck, tone: "success" },
          { label: "رو به پایان (۳۰ روز)", value: n("expiring"), icon: LuTriangleAlert, tone: "gold" },
          { label: "پایان‌یافته", value: n("expired"), icon: LuShieldOff, tone: "danger" },
        ]}
      />
      <div className="toolbar">
        <FilterTabs value={tab} onChange={setTab} options={[["all", "همه", items.length], ["active", "فعال", n("active")], ["expiring", "رو به پایان", n("expiring")], ["expired", "پایان‌یافته", n("expired")]]} />
        <SearchBox value={query} onChange={setQuery} placeholder="جستجوی مشتری یا محصول..." />
      </div>
      <DataTable columns={columns} rows={rows} empty={loading ? "در حال دریافت..." : "موردی پیدا نشد."} footer={`${tofa(rows.length)} گارانتی`} />
      </>
      )}
    </div>
  );
};

export default WarrantiesList;
