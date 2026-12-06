// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ItemDialog from "./ItemDialog";

afterEach(cleanup);

const biryani = {
  _id: "d1",
  name: "Chicken Biryani",
  description: "Basmati rice and chicken",
  img: "x.jpg",
  options: [{ full: 260, half: 140 }],
};

test("starts on the cheapest size and adds the chosen size and quantity", async () => {
  const user = userEvent.setup();
  const onAdd = vi.fn();
  render(<ItemDialog item={biryani} onClose={() => {}} onAdd={onAdd} />);

  expect(screen.getByRole("radio", { name: /half/i })).toBeChecked();
  expect(screen.getByRole("button", { name: /add to cart/i })).toHaveTextContent("140");

  await user.click(screen.getByRole("radio", { name: /full/i }));
  await user.click(screen.getByRole("button", { name: /increase quantity/i }));
  expect(screen.getByRole("button", { name: /add to cart/i })).toHaveTextContent("520");

  await user.click(screen.getByRole("button", { name: /add to cart/i }));
  expect(onAdd).toHaveBeenCalledWith({ item: biryani, size: "full", qty: 2, unitPrice: 260 });
});

test("quantity cannot go below one", async () => {
  render(<ItemDialog item={biryani} onClose={() => {}} onAdd={() => {}} />);
  expect(screen.getByRole("button", { name: /decrease quantity/i })).toBeDisabled();
});

test("hides the size choice when there is only one size", () => {
  render(
    <ItemDialog
      item={{ ...biryani, options: [{ regular: 300 }] }}
      onClose={() => {}}
      onAdd={() => {}}
    />,
  );
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
});
