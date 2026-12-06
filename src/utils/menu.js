import {
  LuHouse, LuUsers, LuBriefcase, LuSend, LuPackage, LuFileText, LuGraduationCap, LuHeadphones,
  LuSettings, LuList, LuTags, LuNewspaper, LuImage, LuSlidersHorizontal, LuUserCog, LuClipboardList,
  LuWrench, LuHistory, LuUserRound, LuQrCode, LuBadgeCheck, LuReceipt, LuFilePlus,
  LuTrendingUp, LuScrollText, LuBell, LuShieldCheck, LuBookOpen, LuTriangleAlert, LuUserPlus, LuLayoutTemplate,
} from "react-icons/lu";
import { canAccess, canEdit } from "./permissions";

// پنل مدیریت زیر این مسیر است؛ مسیرهای ریشه برای سایت عمومی‌اند
export const DASH = "/dashboard";

/**
 * تنها منبع تعریف بخش‌ها (منو، میان‌بر داشبورد، مسیرها).
 * module: بخش دسترسی (utils/permissions.js)؛ زیرمنوها اگر module نداشته باشند از گروه ارث می‌برند.
 * quick: در ردیف میان‌بر داشبورد باشد.
 * ساختار بر اساس «پنل مدیریت» در پیوست شماره ۱ قرارداد است.
 */
export const MENU_ITEMS = [
  { key: "dashboard", label: "داشبورد", icon: LuHouse, path: DASH, end: true, module: "dashboard" },

  { key: "customers", label: "مدیریت مشتریان", icon: LuUsers, path: DASH + "/customers", module: "customers", quick: true },

  {
    key: "staff", label: "کارکنان و نصابان", icon: LuBriefcase, path: DASH + "/staff",
    children: [
      { key: "staff-list", label: "فهرست کارکنان", path: DASH + "/staff", end: true, icon: LuUserRound, module: "staff" },
      { key: "staff-installers", label: "نصاب‌ها", path: DASH + "/staff/installers", icon: LuWrench, module: "installers" },
      { key: "staff-roles", label: "نقش‌ها و دسترسی‌ها", path: DASH + "/staff/roles", icon: LuShieldCheck, module: "roles" },
    ],
  },

  {
    key: "missions", label: "درخواست‌های خدمات", icon: LuSend, path: DASH + "/missions", module: "missions", quick: true,
    children: [
      { key: "missions-active", label: "فهرست درخواست‌ها", path: DASH + "/missions", end: true, icon: LuClipboardList },
      { key: "missions-new", label: "ثبت درخواست", path: DASH + "/missions/new", icon: LuFilePlus, needsEdit: true },
      { key: "missions-assign", label: "تخصیص به تکنسین", path: DASH + "/missions/assign", icon: LuUserRound, needsEdit: true },
      { key: "missions-history", label: "تاریخچه", path: DASH + "/missions/history", icon: LuHistory },
    ],
  },

  {
    key: "products", label: "محصولات و QR", icon: LuPackage, path: DASH + "/products", quick: true,
    children: [
      { key: "products-list", label: "فهرست محصولات", path: DASH + "/products", end: true, icon: LuList, module: "products" },
      { key: "products-categories", label: "دسته‌بندی‌ها", path: DASH + "/products/categories", icon: LuTags, module: "products" },
      { key: "products-qr", label: "QR کد و پرونده محصول", path: DASH + "/products/qr", icon: LuQrCode, module: "qr" },
      { key: "products-warranty-plans", label: "پلن‌های گارانتی", path: DASH + "/products/warranty-plans", icon: LuShieldCheck, module: "warranty" },
      { key: "products-warranties", label: "گارانتی و سرویس", path: DASH + "/products/warranties", icon: LuBadgeCheck, module: "warranty" },
    ],
  },

  { key: "services", label: "مدیریت خدمات", icon: LuHeadphones, path: DASH + "/services", module: "services" },

  {
    key: "registrations", label: "دوره‌ها و ورکشاپ‌ها", icon: LuGraduationCap, path: DASH + "/registrations", module: "courses",
    children: [
      { key: "registrations-workshops", label: "ورکشاپ‌ها", path: DASH + "/registrations/workshops", end: true, icon: LuGraduationCap },
      { key: "registrations-learners", label: "هنرجوها", path: DASH + "/registrations/learners", icon: LuUsers },
    ],
  },

  {
    key: "site-content", label: "محتوای وبسایت", icon: LuFileText, path: DASH + "/site-content", module: "content", quick: true,
    children: [
      { key: "site-pages", label: "صفحات", path: DASH + "/site-content/pages", icon: LuLayoutTemplate },
      { key: "site-articles", label: "مقالات", path: DASH + "/site-content/articles", icon: LuBookOpen },
      { key: "site-news", label: "اخبار", path: DASH + "/site-content/news", icon: LuNewspaper },
      { key: "site-slider", label: "اسلایدر", path: DASH + "/site-content/slider", icon: LuImage },
    ],
  },

  {
    key: "finance", label: "فاکتور و پرداخت", icon: LuReceipt, path: DASH + "/finance", module: "invoices", quick: true,
    children: [
      { key: "finance-list", label: "فاکتورها", path: DASH + "/finance", end: true, icon: LuReceipt },
      { key: "finance-new", label: "ثبت فاکتور", path: DASH + "/finance/new", icon: LuFilePlus, needsEdit: true },
    ],
  },

  {
    key: "reports", label: "گزارش‌ها", icon: LuTrendingUp, path: DASH + "/reports", module: "reports", quick: true,
    children: [
      { key: "reports-technicians", label: "عملکرد تکنسین‌ها", path: DASH + "/reports", end: true, icon: LuWrench },
      { key: "reports-faults", label: "خرابی‌ها و خدمات", path: DASH + "/reports/faults", icon: LuTriangleAlert },
      { key: "reports-activity", label: "لاگ فعالیت‌ها", path: DASH + "/reports/activity", icon: LuScrollText, module: "activity" },
    ],
  },

  {
    key: "settings", label: "تنظیمات", icon: LuSettings, path: DASH + "/settings", bottom: true,
    children: [
      { key: "settings-general", label: "عمومی", path: DASH + "/settings", end: true, icon: LuSlidersHorizontal, module: "settings" },
      { key: "settings-notifications", label: "اعلان‌ها و پیامک", path: DASH + "/settings/notifications", icon: LuBell, module: "notifications" },
      { key: "settings-profile", label: "پروفایل من", path: DASH + "/settings/profile", icon: LuUserCog, module: "profile" },
    ],
  },
];

// بخش دسترسیِ یک برگ: مال خودش یا مال گروه
const moduleOf = (leaf, parent) => leaf.module ?? parent?.module;

// مسیر اولین صفحه‌ی یک آیتم؛ برای گروه‌ها همان اولین زیرمنو
export const firstPath = (item) => item.children?.[0]?.path ?? item.path;

// منوی قابل‌نمایش برای یک نقش (بدون گروه‌های خالی)
export const visibleMenu = (role) =>
  MENU_ITEMS.map((item) => {
    if (!item.children) return canAccess(role, item.module) ? item : null;
    const children = item.children.filter(
      (c) => canAccess(role, moduleOf(c, item)) && (!c.needsEdit || canEdit(role, moduleOf(c, item))),
    );
    return children.length ? { ...item, children } : null;
  }).filter(Boolean);

// همه‌ی برگ‌ها به‌همراه گروهشان (برای جستجوی بالای صفحه)
export const MENU_LEAVES = MENU_ITEMS.flatMap((item) =>
  item.children ? item.children.map((c) => ({ ...c, parent: item, module: moduleOf(c, item) })) : [item],
);

export const findMenuItem = (key) => {
  for (const item of MENU_ITEMS) {
    if (item.key === key) return item;
    const child = item.children?.find((c) => c.key === key);
    if (child) return { ...child, parent: item };
  }
  return null;
};
