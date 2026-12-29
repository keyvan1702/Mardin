import { api } from "./apiService";

/** درخواست نصب مشتری (POST /customer/installation-requests). place: { province, city, address } */
export const sendInstallRequest = ({ province, city, address, description, preferredDate }) =>
  api.customerArea.createRequest({
    province_id: Number(province),
    city_id: Number(city),
    address: address.trim(),
    description: description?.trim() || null,
    preferred_date: preferredDate || null,
  });
