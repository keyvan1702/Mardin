// فهرست آدرس‌های مشتری. API فقط یک آدرس نگه می‌دارد (PUT /profile/customer)،
// پس فهرست در مرورگر است و آخرین آدرس ثبت/ویرایش‌شده به سرور هم فرستاده می‌شود.
const key = (userId) => `mardin_addresses_${userId}`;
const read = (userId) => { try { return JSON.parse(localStorage.getItem(key(userId))); } catch { return null; } };
export const writeAddresses = (userId, list) => { try { localStorage.setItem(key(userId), JSON.stringify(list)); } catch { /* حافظه‌ی مرورگر */ } };

/** اگر هنوز فهرستی نداریم، با آدرس سرور شروع می‌شود (profile = خروجی normalizeCustomer). */
export function loadAddresses(userId, profile) {
  const local = read(userId);
  if (local) return local;
  if (!profile?.address || !profile.provinceId || !profile.cityId) return [];
  return [{ id: 1, address: profile.address, province: String(profile.provinceId), city: String(profile.cityId) }];
}
