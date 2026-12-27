import React from "react";
import { Link, useNavigate } from "react-router-dom";
import Modal from "./crud/Modal";
import FormDialog from "./crud/FormDialog";
import { useToast } from "./ToastContext";
import useApiList from "../hooks/useApiList";
import { api } from "../services/apiService";
import { installDrafts, useInstallDrafts } from "../services/installDrafts";

/**
 * اتصال کد QR به پرونده‌ی بدون QR. یکی از دو طرف معلوم است: draft (انتخاب کد) یا code (انتخاب پرونده).
 */
const AttachQrDialog = ({ draft, code, onClose }) => {
  const toast = useToast();
  const navigate = useNavigate();
  const drafts = useInstallDrafts();
  const { items: codes, loading, error } = useApiList(api.qrCodes.list, { status: "unused", per_page: 500 }, { enabled: !code });

  const empty = code ? !drafts.length : !loading && !error && !codes.length;
  if (empty) {
    return (
      <Modal title="اتصال QR" onClose={onClose} size="sm">
        <div className="modalform">
          <p className="confirmtext">{code ? "پرونده‌ی بدون QR وجود ندارد؛ اول پرونده را ثبت کنید." : "کد آزادی وجود ندارد؛ اول از بخش «کدهای QR» کد بسازید."}</p>
          <footer className="modalfoot">
            <button type="button" className="btnsecondary" onClick={onClose}>بستن</button>
            <Link className="btnprimary" to={code ? "/dashboard/products/installations/new" : "/dashboard/products/qr"}>{code ? "ثبت پرونده" : "ساخت کد QR"}</Link>
          </footer>
        </div>
      </Modal>
    );
  }

  const field = code
    ? { key: "draft", label: "پرونده", options: drafts.map((d) => ({ value: d.id, label: `${d.customerName} — ${d.products}` })) }
    : { key: "code", label: "کد QR آزاد", options: codes.map((q) => ({ value: q.code, label: q.batch_label ? `${q.code} (${q.batch_label})` : q.code })), hint: error || (loading ? "در حال دریافت کدها..." : undefined) };

  return (
    <FormDialog
      title={code ? `اتصال کد ${code} به پرونده` : `اتصال QR به پرونده‌ی ${draft.customerName}`}
      size="md"
      row={null}
      submitLabel="اتصال و ثبت پرونده"
      fields={[{ ...field, type: "select", required: true, span: 2 }]}
      onSubmit={async (v) => {
        const target = code ? drafts.find((d) => d.id === v.draft) : draft;
        if (!target) throw new Error("پرونده پیدا نشد.");
        const row = await api.installations.create({ ...target.body, qr_code: code || v.code });
        installDrafts.remove(target.id);
        toast.success("QR وصل شد و پرونده روی سرور ثبت شد");
        onClose();
        navigate(`/dashboard/products/installations/${row.id}`);
      }}
      onClose={onClose}
    />
  );
};

export default AttachQrDialog;
