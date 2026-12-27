import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LuArrowRight, LuPower, LuFilePlus } from "react-icons/lu";
import PageHeader from "../component/ui/PageHeader";
import Panel from "../component/ui/Panel";
import InfoGrid from "../component/ui/InfoGrid";
import QrCard from "../component/ui/QrCard";
import ConfirmDialog from "../component/crud/ConfirmDialog";
import AttachQrDialog from "../component/AttachQrDialog";
import { useToast } from "../component/ToastContext";
import usePermissions from "../hooks/usePermissions";
import useApiItem from "../hooks/useApiItem";
import { api } from "../services/apiService";
import { fmtDate } from "../utils/format";

// کد QR و پرونده‌ی نصبی که به آن وصل است
const fetchQr = async (id) => {
  const qr = await api.qrCodes.show(id);
  const { items } = await api.installations.list({ search: qr.code, per_page: 20 }).catch(() => ({ items: [] }));
  return { ...qr, installation: items.find((x) => x.qr?.code === qr.code) || null };
};

const QrDetail = () => {
  const { id } = useParams();
  const toast = useToast();
  const { edit } = usePermissions();
  const { item, loading, error, reload } = useApiItem(fetchQr, id);
  const [confirm, setConfirm] = useState(false);
  const [attach, setAttach] = useState(false);

  const back = <Link to="/dashboard/products/qr" className="btnsecondary"><LuArrowRight /> بازگشت</Link>;
  if (!item) {
    return (
      <div className="modulepage">
        <PageHeader title={loading ? "در حال دریافت..." : "QR پیدا نشد"} subtitle={error} actions={back} />
      </div>
    );
  }

  const off = item.status === "deactivated";
  const x = item.installation;

  return (
    <div className="modulepage">
      <PageHeader title="کد QR" subtitle={item.batch_label} actions={back} />
      <div className="detailgrid">
        <QrCard code={item.code} url={item.url} status={item.status}>
          {edit("qr") && (
            <button type="button" className="btnsecondary" onClick={() => setConfirm(true)}>
              <LuPower /> {off ? "فعال‌سازی" : "غیرفعال‌سازی"}
            </button>
          )}
        </QrCard>
        <div className="detailmain">
          <Panel title="پرونده نصب">
            {x ? (
              <>
                <InfoGrid items={[["مشتری", x.customer?.name], ["نصاب", x.technician?.name], ["محصولات", (x.items || []).map((i) => i.product_name).join("، ")], ["تاریخ نصب", fmtDate(x.installed_at?.slice(0, 10))]]} />
                <Link to={`/dashboard/products/installations/${x.id}`} className="btnprimary">مشاهده‌ی پرونده</Link>
              </>
            ) : item.status === "unused" && edit("qr") ? (
              <button type="button" className="btnprimary" onClick={() => setAttach(true)}><LuFilePlus /> اتصال به پرونده نصب</button>
            ) : (
              <p className="muted">پرونده‌ای برای این کد در دسترس نیست.</p>
            )}
          </Panel>
        </div>
      </div>
      {attach && <AttachQrDialog code={item.code} onClose={() => setAttach(false)} />}
      {confirm && (
        <ConfirmDialog
          title={off ? "فعال‌سازی QR" : "غیرفعال‌سازی QR"}
          message={`${off ? "فعال‌سازی" : "غیرفعال‌سازی"} کد ${item.code}؟`}
          confirmLabel="تأیید"
          tone={off ? "primary" : "danger"}
          onConfirm={async () => { await api.qrCodes[off ? "reactivate" : "deactivate"](item.id); toast.success("انجام شد"); reload(); }}
          onClose={() => setConfirm(false)}
        />
      )}
    </div>
  );
};

export default QrDetail;
