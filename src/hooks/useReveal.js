import { useEffect } from "react";

// اضافه کردن m-revealed به عناصر .m-reveal هنگام دیده‌شدن (اگر کاربر انیمیشن کم خواسته باشد بدون انیمیشن)
export default function useReveal(deps = []) {
  useEffect(() => {
    const els = document.querySelectorAll(".m-reveal:not(.m-revealed)");
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((el) => el.classList.add("m-revealed"));
      return undefined;
    }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("m-revealed"); io.unobserve(e.target); }
    }), { threshold: 0.08 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
