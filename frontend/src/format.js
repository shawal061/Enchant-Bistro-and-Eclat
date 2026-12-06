// Prices are whole numbers in the menu data. VITE_CURRENCY is an ISO 4217
// code (USD by default; e.g. BDT for taka).
const currency = import.meta.env.VITE_CURRENCY || "USD";

const formatter = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency,
  maximumFractionDigits: 0,
});

export function formatPrice(amount) {
  return formatter.format(Number(amount) || 0);
}

export function pluralize(count, one, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}
