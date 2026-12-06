import { useEffect, useState } from "react";
import { getSession } from "../services/apiService";

// کاربر واردشده؛ با ورود، خروج یا ویرایش پروفایل فوراً به‌روز می‌شود
export default function useSessionUser() {
  const [user, setUser] = useState(getSession);
  useEffect(() => {
    const sync = () => setUser(getSession());
    window.addEventListener("mardin:session", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("mardin:session", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return user;
}
