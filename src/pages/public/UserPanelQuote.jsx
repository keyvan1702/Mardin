import React from "react";
import QuoteCalculator from "../../component/public/QuoteCalculator";

export default function UserPanelQuote() {
  return (
    <div className="p-up-requests">
      <header className="p-up-head">
        <div>
          <span className="p-eyebrow">قیمت</span>
          <h1 className="p-up-title">استعلام دقیق قیمت</h1>
          <p className="p-up-sub">ابعاد، نوع تیغه و موتور و روش نصب را مشخص کنید تا ریز قیمت را ببینید. قیمت قطعی بعد از بازدید اعلام می‌شود.</p>
        </div>
      </header>
      <QuoteCalculator />
    </div>
  );
}
