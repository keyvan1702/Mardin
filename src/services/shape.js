// برای پاسخ‌هایی که ساختارشان در api.json تعریف نشده: آرایه را از حالت‌های رایج بیرون می‌کشد
export const asArray = (d) => (Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : []);
export const asList = (fn) => () => fn().then((d) => ({ items: asArray(d), meta: null }));
