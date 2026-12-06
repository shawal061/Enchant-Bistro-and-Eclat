import { expect, test } from "vitest";
import { formatPrice, pluralize } from "./format";

test("formatPrice shows whole amounts with a currency sign", () => {
  expect(formatPrice(260)).toMatch(/260/);
  expect(formatPrice(260)).toMatch(/\$|USD/);
  expect(formatPrice("x")).toMatch(/0/);
});

test("pluralize picks the right word", () => {
  expect(pluralize(1, "item")).toBe("1 item");
  expect(pluralize(3, "item")).toBe("3 items");
});
