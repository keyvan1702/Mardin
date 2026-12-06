import {
  createBrowserRouter,
  useOutletContext,
  useLocation,
  Navigate,
} from "react-router-dom";

import App from "../App";
import Maindashboard from "../pages/Maindashboard";
import DashboardHome from "./DashboardHome";
import ModulePage from "./ModulePage";
import Login, { getStoredUser, clearUser } from "./Login";

// ================= IMPORT PUBLIC PAGES =================
import HomePage from "../pages/public/HomePage";
import PublicProducts from "../pages/public/PublicProducts";
import PublicSingleProduct from "../pages/public/PublicSingleProduct"; // <-- اضافه شد
import PublicServices from "../pages/public/PublicServices";
import PublicCalculator from "../pages/public/PublicCalculator";
import PublicAbout from "../pages/public/PublicAbout";
import PublicContact from "../pages/public/PublicContact";
import PublicBlog from "../pages/public/PublicBlog";
import PublicPost from "../pages/public/PublicPost";
import PublicPortfolio from "../pages/public/PublicPortfolio";
import PublicCareers from "../pages/public/PublicCareers";
import PublicCourses from "../pages/public/PublicCourses";
import PublicFaq from "../pages/public/PublicFaq";
import PublicWarranty from "../pages/public/PublicWarranty";
import PublicRequest from "../pages/public/PublicRequest";
import PublicJoin from "../pages/public/PublicJoin";
import PublicAccount from "../pages/public/PublicAccount";
import PublicNotFound from "../pages/public/PublicNotFound";

// ================= IMPORT DASHBOARD PAGES =================
import CustomersList from "../pages/CustomersList";
import UserDetail from "../pages/UserDetail";
import MissionForm from "../pages/MissionForm";
import StaffList from "../pages/StaffList";
import StaffInstallers from "../pages/StaffInstallers";
import RolesAccess from "../pages/RolesAccess";
import MissionsList from "../pages/MissionsList";
import MissionDetail from "../pages/MissionDetail";
import MissionsAssign from "../pages/MissionsAssign";
import MissionsHistory from "../pages/MissionsHistory";
import WorkshopsList from "../pages/WorkshopsList";
import LearnersList from "../pages/LearnersList";
import ProductsList from "../pages/ProductsList";
import ProductsCategories from "../pages/ProductsCategories";
import ProductDetail from "../pages/ProductDetail";
import WarrantyPlans from "../pages/WarrantyPlans";
import QrList from "../pages/QrList";
import QrDetail from "../pages/QrDetail";
import WarrantiesList from "../pages/WarrantiesList";
import ServicesList from "../pages/ServicesList";
import PagesList from "../pages/PagesList";
import ArticlesList from "../pages/ArticlesList";
import SiteNews from "../pages/SiteNews";
import SiteSlider from "../pages/SiteSlider";
import ContentForm from "../pages/ContentForm";
import InvoicesList from "../pages/InvoicesList";
import InvoiceForm from "../pages/InvoiceForm";
import ReportTechnicians from "../pages/ReportTechnicians";
import ReportFaults from "../pages/ReportFaults";
import ActivityLog from "../pages/ActivityLog";
import SettingsGeneral from "../pages/SettingsGeneral";
import NotificationsSettings from "../pages/NotificationsSettings";
import SettingsProfile from "../pages/SettingsProfile";

import Layout from "../pages/Layout";

import usePermissions from "../hooks/usePermissions";
import { MENU_ITEMS, DASH, firstPath } from "../utils/menu";
import { isPanelAdmin } from "../services/apiService";

function hasValidSession() {
  const user = getStoredUser();
  const ok = !!user && typeof user.token === "string" && user.token.trim() !== "";
  if (!ok && user) clearUser();
  return ok;
}

function RequireAuth({ children }) {
  const location = useLocation();
  if (!hasValidSession()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  // مشتری، نصاب و هنرجو توکن دارند ولی اجازه‌ی ورود به پنل ندارند
  if (!isPanelAdmin(getStoredUser()?.roles)) return <Navigate to="/account" replace />;
  return children;
}

function PublicOnly({ children }) {
  if (hasValidSession()) return <Navigate to={isPanelAdmin(getStoredUser()?.roles) ? "/dashboard" : "/account"} replace />;
  return children;
}

function RequireModule({ module, edit: needsEdit, children }) {
  const { access, edit } = usePermissions();
  if (module && !access(module)) return <Navigate to="/dashboard" replace />;
  if (module && needsEdit && !edit(module)) return <Navigate to="/dashboard" replace />;
  return children;
}

function DashboardRoute() {
  const { stats, siteStats, range, chartLoading, error, actions } = useOutletContext();
  return (
    <DashboardHome
      stats={stats}
      range={range}
      error={error}
      onRangeChange={actions.setRange}
      onRetry={actions.refreshAll}
    />
  );
}

const STATIC_ROUTES = [
  { path: "customers", element: <CustomersList />, module: "customers" },
  { path: "users/:id", element: <UserDetail /> },
  { path: "staff", element: <StaffList />, module: "staff" },
  { path: "staff/installers", element: <StaffInstallers />, module: "installers" },
  { path: "staff/roles", element: <RolesAccess />, module: "roles" },
  { path: "missions", element: <MissionsList />, module: "missions" },
  { path: "missions/new", element: <MissionForm />, module: "missions", edit: true },
  { path: "missions/assign", element: <MissionsAssign />, module: "missions", edit: true },
  { path: "missions/history", element: <MissionsHistory />, module: "missions" },
  { path: "missions/:id", element: <MissionDetail />, module: "missions" },
  { path: "products", element: <ProductsList />, module: "products" },
  { path: "products/categories", element: <ProductsCategories />, module: "products" },
  { path: "products/warranty-plans", element: <WarrantyPlans />, module: "warranty" },
  { path: "products/:id", element: <ProductDetail />, module: "products" },
  { path: "products/qr", element: <QrList />, module: "qr" },
  { path: "products/qr/:id", element: <QrDetail />, module: "qr" },
  { path: "products/warranties", element: <WarrantiesList />, module: "warranty" },
  { path: "services", element: <ServicesList />, module: "services" },
  { path: "registrations/workshops", element: <WorkshopsList />, module: "courses" },
  { path: "registrations/learners", element: <LearnersList />, module: "courses" },
  { path: "registrations/workshops/registrations", element: <Navigate to="/dashboard/registrations/learners" replace />, module: "courses" },
  { path: "registrations/resumes", element: <Navigate to="/dashboard/registrations/learners" replace />, module: "courses" },
  { path: "site-content/pages", element: <PagesList />, module: "content" },
  { path: "site-content/articles", element: <ArticlesList />, module: "content" },
  { path: "site-content/news", element: <SiteNews />, module: "content" },
  { path: "site-content/slider", element: <SiteSlider />, module: "content" },
  { path: "site-content/:type/:id", element: <ContentForm />, module: "content", edit: true },
  { path: "finance", element: <InvoicesList />, module: "invoices" },
  { path: "finance/new", element: <InvoiceForm />, module: "invoices", edit: true },
  { path: "finance/:id", element: <InvoiceForm />, module: "invoices", edit: true },
  { path: "reports", element: <ReportTechnicians />, module: "reports" },
  { path: "reports/faults", element: <ReportFaults />, module: "reports" },
  { path: "reports/activity", element: <ActivityLog />, module: "activity" },
  { path: "settings", element: <SettingsGeneral />, module: "settings" },
  { path: "settings/notifications", element: <NotificationsSettings />, module: "notifications" },
  { path: "settings/profile", element: <SettingsProfile />, module: "profile" },
];

const implementedPaths = new Set(STATIC_ROUTES.map((r) => r.path));
const moduleRoutes = [];
for (const item of MENU_ITEMS) {
  if (item.key === "dashboard") continue;
  if (item.children?.length && !implementedPaths.has(item.path.slice(DASH.length + 1))) {
    moduleRoutes.push({ path: item.path.slice(DASH.length + 1), element: <Navigate to={firstPath(item)} replace /> });
  }
  const leaves = item.children?.length ? item.children : [item];
  for (const leaf of leaves) {
    const p = leaf.path.slice(DASH.length + 1);
    if (implementedPaths.has(p)) continue;
    moduleRoutes.push({
      path: p,
      element: (
        <RequireModule module={leaf.module ?? item.module}>
          <ModulePage itemKey={leaf.key} />
        </RequireModule>
      ),
    });
  }
}

const Routers = createBrowserRouter([
  // ================= AUTH ROUTE =================
  {
    path: "/login",
    element: <PublicOnly><Login /></PublicOnly>,
  },

  // ================= PUBLIC SITE ROUTES =================
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "products", element: <PublicProducts /> },
      { path: "products/:id", element: <PublicSingleProduct /> }, // <-- مسیر جدید
      { path: "services", element: <PublicServices /> },
      { path: "calculator", element: <PublicCalculator /> },
      { path: "about", element: <PublicAbout /> },
      { path: "contact", element: <PublicContact /> },
      { path: "portfolio", element: <PublicPortfolio /> },
      { path: "blog", element: <PublicBlog /> },
      { path: "blog/:slug", element: <PublicPost /> },
      { path: "careers", element: <PublicCareers /> },
      { path: "courses", element: <PublicCourses /> },
      { path: "faq", element: <PublicFaq /> },
      { path: "warranty", element: <PublicWarranty /> },
      { path: "warranty/:code", element: <PublicWarranty /> },
      { path: "request", element: <PublicRequest /> },
      { path: "join", element: <PublicJoin /> },
      { path: "account", element: <PublicAccount /> },
      { path: "*", element: <PublicNotFound /> },
    ],
  },

  // ================= DASHBOARD ROUTES =================
  {
    path: "/dashboard",
    element: <RequireAuth><App /></RequireAuth>,
    children: [
      {
        path: "",
        element: <Maindashboard />,
        children: [
          { path: "", element: <DashboardRoute /> },
          ...STATIC_ROUTES.map((r) => ({
            path: r.path,
            element: <RequireModule module={r.module} edit={r.edit}>{r.element}</RequireModule>,
          })),
          ...moduleRoutes,
        ],
      },
    ],
  },

]);

export default Routers;