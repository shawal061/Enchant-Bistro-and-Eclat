// Display names for order statuses (see backend/models/Order.js)
export const STATUS_LABELS = {
  placed: "Placed",
  preparing: "Preparing",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// The normal path an order takes, in order
export const STATUS_STEPS = ["placed", "preparing", "out_for_delivery", "delivered"];

// Bootstrap colour per status (admin badges)
export const STATUS_STYLES = {
  placed: "secondary",
  preparing: "warning",
  out_for_delivery: "info",
  delivered: "success",
  cancelled: "danger",
};

export function statusTone(status) {
  if (status === "delivered") return "delivered";
  if (status === "cancelled") return "cancelled";
  return "active";
}
