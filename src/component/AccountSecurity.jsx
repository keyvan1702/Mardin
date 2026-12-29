import React, { useState } from "react";
import Panel from "./ui/Panel";
import FormDialog from "./crud/FormDialog";
import ConfirmDialog from "./crud/ConfirmDialog";
import { useToast } from "./ToastContext";
import { api } from "../services/apiService";
import { toLatinDigits, toFaDigits } from "../utils/format";

/** رمز عبور، ایمیل و خروج از همه‌ی دستگاه‌ها. */
const AccountSecurity = ({ user, onLoggedOutAll }) => {
  const toast = useToast();
  const [dialog, setDialog] = useState(null); // password | email | logoutAll
  const done = (msg) => { toast.success(msg); setDialog(null); };

  const openEmail = async () => {
    try {
      await api.profile.sendCurrentPhoneCode();
      toast.info("کد تأیید به شماره‌ی فعلی پیامک شد");
    } catch (e) { toast.error(e.message); }
    setDialog("email");
  };

  return (
    <Panel title="امنیت حساب" hint={user?.email ? `ایمیل: ${user.email}${user.emailVerified ? "" : " (تأییدنشده)"}` : "ایمیلی ثبت نشده است"}>
      <div className="detailactions">
        <button type="button" className="btnsecondary" onClick={() => setDialog("password")}>تغییر / ثبت رمز عبور</button>
        <button type="button" className="btnsecondary" onClick={openEmail}>{user?.email ? "تغییر ایمیل" : "ثبت ایمیل"}</button>
        {user?.email && !user.emailVerified && (
          <button type="button" className="btnsecondary" onClick={() => api.profile.resendEmailVerification().then(() => toast.success("لینک تأیید ایمیل شد")).catch((e) => toast.error(e.message))}>ارسال دوباره‌ی لینک تأیید</button>
        )}
        <button type="button" className="btnsecondary" onClick={() => setDialog("logoutAll")}>خروج از همه‌ی دستگاه‌ها</button>
      </div>

      {dialog === "password" && (
        <FormDialog
          title="رمز عبور"
          size="sm"
          row={{}}
          fields={[
            { key: "current_password", label: "رمز فعلی (اگر دارید)", type: "password", span: 2 },
            { key: "password", label: "رمز جدید", type: "password", required: true, span: 2 },
            { key: "password_confirmation", label: "تکرار رمز جدید", type: "password", required: true, span: 2 },
          ]}
          onSubmit={async (v) => {
            if (v.password !== v.password_confirmation) throw new Error("رمز جدید و تکرار آن یکسان نیست.");
            await api.profile.changePassword({ current_password: v.current_password, password: v.password, password_confirmation: v.password_confirmation, keep_current: true });
            done("رمز ذخیره شد؛ بقیه‌ی نشست‌ها بسته شدند");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "email" && (
        <FormDialog
          title="ایمیل"
          size="sm"
          row={{}}
          fields={[
            { key: "email", label: "ایمیل جدید", type: "text", required: true, dir: "ltr", span: 2 },
            { key: "code", label: `کد پیامک‌شده به ${toFaDigits(user?.phone || "شماره‌ی شما")}`, type: "tel", required: true, span: 2 },
            { key: "password", label: "رمز عبور (اگر دارید)", type: "password", span: 2 },
          ]}
          onSubmit={async (v) => {
            await api.profile.changeEmail({ email: v.email.trim(), password: v.password, current_phone_code: toLatinDigits(v.code).trim() });
            done("لینک تأیید به ایمیل جدید فرستاده شد؛ بعد از باز کردن آن ایمیل عوض می‌شود");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "logoutAll" && (
        <ConfirmDialog
          title="خروج از همه‌ی دستگاه‌ها"
          message="از همه‌ی دستگاه‌ها، از جمله همین دستگاه، خارج می‌شوید."
          confirmLabel="خروج"
          tone="danger"
          onConfirm={async () => { await api.auth.logoutAll(); onLoggedOutAll(); }}
          onClose={() => setDialog(null)}
        />
      )}
    </Panel>
  );
};

export default AccountSecurity;
