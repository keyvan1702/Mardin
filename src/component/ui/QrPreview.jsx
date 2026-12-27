import React from "react";
import { QRCodeSVG } from "qrcode.react";

// آدرسی که داخل QR می‌رود: url سرور، وگرنه صفحه‌ی استعلام همین سایت
export const qrTarget = (code, url) => url || `${window.location.origin}/qr/${encodeURIComponent(code)}`;

// QR واقعی و قابل اسکن
const QrPreview = ({ code, url, size = 120, inactive = false }) => (
  <QRCodeSVG
    className={`qrpreview ${inactive ? "qrpreview-off" : ""}`}
    value={qrTarget(code, url)}
    size={size}
    marginSize={2}
    level="M"
    bgColor="#ffffff"
    fgColor="#25282b"
    title={`QR ${code}`}
  />
);

export default QrPreview;
