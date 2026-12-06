// Display names and Bootstrap colours for order statuses (see backend/models/Order.js)
export const STATUS_LABELS = {
    placed: 'Placed',
    preparing: 'Preparing',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
};
export const STATUS_STYLES = {
    placed: 'secondary',
    preparing: 'warning',
    out_for_delivery: 'info',
    delivered: 'success',
    cancelled: 'danger',
};
