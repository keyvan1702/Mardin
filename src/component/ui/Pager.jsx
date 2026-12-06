import React from "react";
import { LuChevronRight, LuChevronLeft } from "react-icons/lu";
import { tofa } from "../../utils/format";

// صفحه‌بندی فهرست‌های API؛ meta از useApiList
const Pager = ({ page, lastPage, onChange }) =>
  lastPage > 1 ? (
    <nav className="pager" aria-label="صفحه‌بندی">
      <button type="button" className="btnicon" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="صفحه‌ی قبل"><LuChevronRight /></button>
      <span>صفحه‌ی {tofa(page)} از {tofa(lastPage)}</span>
      <button type="button" className="btnicon" onClick={() => onChange(page + 1)} disabled={page >= lastPage} aria-label="صفحه‌ی بعد"><LuChevronLeft /></button>
    </nav>
  ) : null;

export default Pager;
