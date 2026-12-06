import { useEffect, useState } from "react";

// مقدار را با تأخیر برمی‌گرداند (برای جستجو که با هر حرف درخواست نرود)
export default function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
