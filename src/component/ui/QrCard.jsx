import React from "react";
import { LuPrinter } from "react-icons/lu";
import QrPreview from "./QrPreview";
import Badge from "../table/Badge";
import { QR_STATUS } from "../../services/labels";

// برچسب QR یک پرونده؛ «چاپ» فقط همین برچسب را چاپ می‌کند (style.css → .qrprint)
const QrCard = ({ code, url, status, caption, children }) => (
  <aside className="qrcard">
    <div className="qrprint">
      <QrPreview code={code} url={url} size={180} inactive={status === "deactivated"} />
      <strong className="qrcode" dir="ltr">{code}</strong>
      {caption && <span>{caption}</span>}
    </div>
    <Badge tone={QR_STATUS[status]?.tone}>{QR_STATUS[status]?.label || status}</Badge>
    <div className="qractions">
      <button type="button" className="btnsecondary" onClick={() => window.print()}><LuPrinter /> چاپ QR</button>
      {children}
    </div>
  </aside>
);

export default QrCard;
