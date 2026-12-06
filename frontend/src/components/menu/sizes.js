// A menu item's sizes: [{ size: "half", price: 130 }, ...], cheapest first.
export function sizesOf(item) {
  const options = (item.options && item.options[0]) || {};
  return Object.entries(options)
    .map(([size, price]) => ({ size, price: Number(price) }))
    .filter((s) => Number.isFinite(s.price))
    .sort((a, b) => a.price - b.price);
}

export function sizeLabel(size) {
  return size.charAt(0).toUpperCase() + size.slice(1);
}
