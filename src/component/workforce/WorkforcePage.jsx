import React, { useEffect, useRef, useState } from "react";
import { LuCircleCheck, LuCircleX, LuChevronRight, LuChevronLeft, LuDownload, LuEye, LuPencil } from "react-icons/lu";
import PageHeader from "../ui/PageHeader";
import SearchBox from "../ui/SearchBox";
import FilterTabs from "../ui/FilterTabs";
import Person from "../ui/Person";
import AddAction from "../ui/AddAction";
import InfoGrid from "../ui/InfoGrid";
import GeoFilter from "../ui/GeoFilter";
import PlaceCell from "../ui/PlaceCell";
import Modal from "../crud/Modal";
import FormDialog from "../crud/FormDialog";
import ConfirmDialog from "../crud/ConfirmDialog";
import DataTable from "../table/DataTable";
import Badge from "../table/Badge";
import { useToast } from "../ToastContext";
import usePermissions from "../../hooks/usePermissions";
import useApiList from "../../hooks/useApiList";
import { api, apiErrorMessage } from "../../services/apiService";
import { geo } from "../../services/geo";
import { logActivity } from "../../services/actions";
import { fmtDate, norm, toFaDigits, tofa } from "../../utils/format";
import { normalizePhone } from "../Login";

const PER_PAGE = 20;
const APPROVAL = {
  pending: { label: "در انتظار بررسی", tone: "gold" },
  approved: { label: "تأییدشده", tone: "success" },
  rejected: { label: "ردشده", tone: "danger" },
};
const CV_ACCEPT = "application/pdf,image/jpeg,image/png";
const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";

// پرونده‌ی نیروی کار (نصاب/هنرجو): اطلاعات، پیش‌نمایش عکس (فایل خصوصی با توکن) و دانلود رزومه/عکس
function DetailDialog({ item, kind, noun, onClose }) {
  const toast = useToast();
  const [photo, setPhoto] = useState({ url: "", state: "loading" }); // loading | ok | none
  const urlRef = useRef("");

  useEffect(() => {
    let alive = true;
    api.workforce[kind]
      .file(item.id, "photo")
      .then(({ blob }) => {
        if (!alive) return;
        urlRef.current = URL.createObjectURL(blob);
        setPhoto({ url: urlRef.current, state: "ok" });
      })
      .catch(() => alive && setPhoto({ url: "", state: "none" }));
    return () => {
      alive = false;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, [item.id, kind]);

  const download = (fileKind) => api.workforce[kind].download(item.id, fileKind).catch((e) => toast.error(apiErrorMessage(e)));
  const st = APPROVAL[item.approvalStatus] || APPROVAL.pending;

  return (
    <Modal title={`پرونده‌ی ${item.user.name || noun}`} onClose={onClose} size="md">
      <div className="modalform">
        <div className="filepreview">
          {photo.state === "ok" ? <img src={photo.url} alt={`عکس ${item.user.name}`} /> : <span className="filepreview-empty">{photo.state === "loading" ? "در حال بارگذاری..." : "بدون عکس"}</span>}
          <div className="filebtns">
            <button type="button" className="btnsecondary" onClick={() => download("cv")}><LuDownload /> دانلود رزومه</button>
            <button type="button" className="btnsecondary" onClick={() => download("photo")}><LuDownload /> دانلود عکس</button>
          </div>
        </div>
        {item.approvalStatus === "rejected" && item.rejectionReason && <p className="rejectnote">دلیل رد: {item.rejectionReason}</p>}
        <InfoGrid
          items={[
            ["وضعیت", <Badge key="s" tone={st.tone}>{st.label}</Badge>],
            ["شماره موبایل", <span key="p" dir="ltr">{toFaDigits(item.user.phone)}</span>],
            ["ایمیل", item.user.email ? <span key="e" dir="ltr">{item.user.email}</span> : null],
            ["تاریخ تولد", item.birthDate ? fmtDate(item.birthDate) : null],
            ["گواهینامه", item.hasDrivingLicense == null ? null : item.hasDrivingLicense ? "دارد" : "ندارد"],
            ["استان / شهر", <PlaceCell key="g" provinceId={item.provinceId} cityId={item.cityId} province={item.province} city={item.city} />],
            ["آدرس", item.address || null],
            ["تاریخ ثبت", item.createdAt ? fmtDate(item.createdAt) : null],
            ["تاریخ بررسی", item.reviewedAt ? fmtDate(item.reviewedAt) : null],
          ]}
        />
        <footer className="modalfoot">
          <button type="button" className="btnsecondary" onClick={onClose}>بستن</button>
        </footer>
      </div>
    </Modal>
  );
}

/**
 * مدیریت نیروی کار (workforce): نصاب‌ها (/admin/technicians) و هنرجوها (/admin/learners).
 * درخواست همکاری با وضعیت تأیید (در انتظار / تأییدشده / ردشده)، ثبت و ویرایش با رزومه و عکس (multipart)،
 * تأیید و رد با دلیل. هیچ داده‌ی محلی‌ای در کار نیست.
 *
 * props: kind ("technicians" | "learners")، module (کلید دسترسی پنل)، title، subtitle، noun، addLabel
 */
const WorkforcePage = ({ kind, module, title, subtitle, noun, addLabel }) => {
  const toast = useToast();
  const { edit, isSuperAdmin } = usePermissions();
  const canManage = isSuperAdmin || edit(module); // دسترسی نهایی را سرور با 403 کنترل می‌کند

  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [place, setPlace] = useState({ province: "", city: "" });
  const [dialog, setDialog] = useState(null); // { type: view | create | edit | approve | reject, item? }

  useEffect(() => {
    const t = setTimeout(() => { setQ(norm(query.trim()) ? query.trim() : ""); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [query]);

  const { items: rows, meta, loading, error, reload } = useApiList(api.workforce[kind].list, {
    q,
    page,
    per_page: PER_PAGE,
    direction: "desc",
    sort: "created_at",
    approval_status: tab === "all" ? "" : tab,
    province_id: place.province,
    city_id: place.city,
  });

  const columns = [
    {
      key: "name", header: noun,
      render: (t) => (
        <button type="button" className="personlink" onClick={() => setDialog({ type: "view", item: t })}>
          <Person name={t.user.name || "بدون نام"} sub={toFaDigits(t.user.phone)} subLtr />
        </button>
      ),
    },
    { key: "place", header: "استان / شهر", render: (t) => <PlaceCell provinceId={t.provinceId} cityId={t.cityId} province={t.province} city={t.city} /> },
    { key: "license", header: "گواهینامه", render: (t) => (t.hasDrivingLicense == null ? <span className="muted">—</span> : t.hasDrivingLicense ? "دارد" : "ندارد") },
    { key: "status", header: "وضعیت", render: (t) => <Badge tone={(APPROVAL[t.approvalStatus] || APPROVAL.pending).tone}>{(APPROVAL[t.approvalStatus] || APPROVAL.pending).label}</Badge> },
    { key: "createdAt", header: "تاریخ ثبت", render: (t) => (t.createdAt ? fmtDate(t.createdAt) : <span className="muted">—</span>) },
    {
      key: "actions", header: "", className: "colactions",
      render: (t) => (
        <div className="table-actions">
          <button type="button" className="btnicon" title="مشاهده‌ی پرونده" aria-label={`مشاهده‌ی ${t.user.name}`} onClick={() => setDialog({ type: "view", item: t })}><LuEye /></button>
          {canManage && t.approvalStatus === "pending" && (
            <>
              <button type="button" className="btnicon" title="تأیید" aria-label={`تأیید ${t.user.name}`} onClick={() => setDialog({ type: "approve", item: t })}><LuCircleCheck /></button>
              <button type="button" className="btnicon btnicon-danger" title="رد" aria-label={`رد ${t.user.name}`} onClick={() => setDialog({ type: "reject", item: t })}><LuCircleX /></button>
            </>
          )}
          {canManage && <button type="button" className="btnicon" title="ویرایش" aria-label={`ویرایش ${t.user.name}`} onClick={() => setDialog({ type: "edit", item: t })}><LuPencil /></button>}
        </div>
      ),
    },
  ];

  // فیلدهای مشترک؛ در ساخت رزومه و عکس اجباری‌اند و در ویرایش فقط برای جایگزینی
  const fieldsFor = (isCreate) => (v) => [
    { key: "name", label: "نام و نام خانوادگی", type: "text", required: true, span: 2 },
    { key: "phone", label: "شماره موبایل", type: "tel", required: true, strictPhone: true },
    { key: "email", label: "ایمیل (اختیاری)", type: "email" },
    { key: "birth_date", label: "تاریخ تولد", type: "date", required: isCreate },
    { key: "has_driving_license", label: "گواهینامه دارد", type: "switch" },
    { key: "province_id", label: "استان", type: "select", required: true, options: geo.provinces() },
    { key: "city_id", label: "شهر", type: "select", required: true, dependsOn: "province_id", options: geo.cities(v.province_id), placeholder: v.province_id ? "انتخاب کنید" : "ابتدا استان را انتخاب کنید", readOnly: !v.province_id },
    { key: "address", label: "آدرس", type: "textarea", required: true, span: 2, maxLen: 500 },
    { key: "cv", label: isCreate ? "رزومه (PDF یا تصویر، تا ۱۰ مگابایت)" : "جایگزینی رزومه (اختیاری)", type: "file", required: isCreate, accept: CV_ACCEPT, maxKB: 10240, span: 2 },
    { key: "photo", label: isCreate ? "عکس پرسنلی (نسبت ۳:۴، تا ۵ مگابایت)" : "جایگزینی عکس (نسبت ۳:۴، اختیاری)", type: "file", required: isCreate, accept: PHOTO_ACCEPT, maxKB: 5120, aspect: [3, 4], span: 2, hint: "اگر نسبت عکس ۳:۴ نباشد، خودکار از وسط برش می‌خورد." },
  ];

  const payload = (v) => ({
    name: v.name,
    phone: normalizePhone(v.phone),
    email: v.email,
    birth_date: v.birth_date,
    has_driving_license: !!v.has_driving_license,
    province_id: v.province_id ? Number(v.province_id) : "",
    city_id: v.city_id ? Number(v.city_id) : "",
    address: v.address,
    cv: v.cv,
    photo: v.photo,
  });

  const lastPage = meta?.lastPage || 1;
  const total = meta?.total;
  const item = dialog?.item;

  return (
    <div className="modulepage">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={canManage ? <AddAction onClick={() => setDialog({ type: "create" })}>{addLabel}</AddAction> : null}
      />

      <div className="toolbar">
        <FilterTabs value={tab} onChange={(v) => { setTab(v); setPage(1); }} options={[["pending", "در انتظار"], ["approved", "تأییدشده"], ["rejected", "ردشده"], ["all", "همه"]]} />
        <GeoFilter province={place.province} city={place.city} onChange={(p) => { setPlace(p); setPage(1); }} />
        <SearchBox value={query} onChange={setQuery} placeholder="جستجوی نام، موبایل یا ایمیل..." />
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
        empty={loading ? "در حال بارگذاری..." : "موردی در این دسته پیدا نشد."}
        footer={loading ? "در حال دریافت اطلاعات..." : total != null ? `${tofa(total)} ${noun}` : `${tofa(rows.length)} ${noun}`}
      />

      {lastPage > 1 && (
        <nav className="pager" aria-label="صفحه‌بندی">
          <button type="button" className="btnicon" onClick={() => setPage((p) => p - 1)} disabled={page <= 1} aria-label="صفحه‌ی قبل"><LuChevronRight /></button>
          <span>صفحه‌ی {tofa(page)} از {tofa(lastPage)}</span>
          <button type="button" className="btnicon" onClick={() => setPage((p) => p + 1)} disabled={page >= lastPage} aria-label="صفحه‌ی بعد"><LuChevronLeft /></button>
        </nav>
      )}

      {dialog?.type === "view" && <DetailDialog item={item} kind={kind} noun={noun} onClose={() => setDialog(null)} />}

      {dialog?.type === "create" && (
        <FormDialog
          title={`ثبت ${noun} جدید`}
          fields={fieldsFor(true)}
          row={{}}
          size="md"
          submitLabel="ثبت و تأیید"
          onSubmit={async (v) => {
            await api.workforce[kind].create(payload(v));
            logActivity("create", `ثبت ${noun}`, v.name);
            toast.success(`${noun} ثبت شد`);
            setDialog(null);
            setTab("approved");
            setPage(1);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.type === "edit" && (
        <FormDialog
          title={`ویرایش ${item.user.name}`}
          fields={fieldsFor(false)}
          row={{
            name: item.user.name, phone: item.user.phone, email: item.user.email, birth_date: item.birthDate ? String(item.birthDate).slice(0, 10) : "",
            has_driving_license: item.hasDrivingLicense, province_id: item.provinceId, city_id: item.cityId, address: item.address,
          }}
          size="md"
          onSubmit={async (v) => {
            await api.workforce[kind].update(item.id, payload(v));
            logActivity("update", `ویرایش ${noun}`, v.name);
            toast.success("تغییرات ذخیره شد");
            setDialog(null);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.type === "approve" && (
        <ConfirmDialog
          title={`تأیید ${noun}`}
          confirmLabel="تأیید"
          tone="primary"
          message={`درخواست «${item.user.name}» تأیید و حساب او به‌عنوان ${noun} فعال شود؟`}
          onConfirm={async () => {
            await api.workforce[kind].approve(item.id);
            logActivity("update", `تأیید ${noun}`, item.user.name);
            toast.success(`${noun} تأیید شد`);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.type === "reject" && (
        <FormDialog
          title={`رد درخواست ${item.user.name}`}
          fields={[{ key: "reason", label: "دلیل رد", type: "textarea", required: true, span: 2, maxLen: 500, hint: "این دلیل برای متقاضی ثبت می‌شود." }]}
          row={{}}
          submitLabel="رد درخواست"
          size="sm"
          onSubmit={async (v) => {
            await api.workforce[kind].reject(item.id, v.reason);
            logActivity("update", `رد ${noun}`, item.user.name);
            toast.info("درخواست رد شد");
            setDialog(null);
            reload();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

export default WorkforcePage;
