import React from "react";
import FormDialog from "./crud/FormDialog";
import { useToast } from "./ToastContext";
import useProducts from "../hooks/useProducts";
import { api, PRICE_TYPES } from "../services/apiService";
import { logActivity } from "../services/actions";
import { toInt } from "../utils/number";

// تخصیص یک پلن گارانتی به محصول از سمت پلن (پلن‌های قبلی محصول حفظ می‌شوند)
const AssignPlanDialog = ({ plan, onClose }) => {
  const toast = useToast();
  const { products, error } = useProducts();

  return (
    <FormDialog
      title={`تخصیص «${plan.name}» به محصول`}
      size="md"
      row={null}
      submitLabel="تخصیص"
      fields={[
        { key: "product_id", label: "محصول", type: "select", required: true, span: 2, options: products.map((p) => ({ value: p.id, label: p.name })), hint: error || undefined },
        { key: "price_type", label: "نوع قیمت گارانتی", type: "select", required: true, default: "fixed", options: Object.entries(PRICE_TYPES).map(([value, label]) => ({ value, label })) },
        { key: "price_value", label: "مقدار", type: "tel", default: "0", hint: "۰ یعنی رایگان" },
      ]}
      onSubmit={async (v) => {
        const value = toInt(v.price_value);
        if (v.price_type === "percent" && (value < 1 || value > 100)) throw new Error("درصد باید بین ۱ تا ۱۰۰ باشد.");
        // PUT کل فهرست را جایگزین می‌کند؛ پس اول پلن‌های فعلی خوانده می‌شوند
        const product = await api.products.show(Number(v.product_id));
        const others = product.warrantyPlans
          .filter((w) => w.planId !== plan.id)
          .map((w) => ({ warranty_plan_id: w.planId, price_type: w.priceType, price_value: w.priceValue }));
        await api.products.setWarrantyPlans(product.id, [...others, { warranty_plan_id: plan.id, price_type: v.price_type, price_value: value }]);
        logActivity("update", "تخصیص گارانتی به محصول", `${plan.name} ← ${product.name}`);
        toast.success(`گارانتی به «${product.name}» تخصیص یافت`);
        onClose();
      }}
      onClose={onClose}
    />
  );
};

export default AssignPlanDialog;
