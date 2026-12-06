// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { CartProvider } from "../components/ContextReducer";
import Cart from "./Cart";

const renderCart = () =>
  render(
    <MemoryRouter>
      <CartProvider>
        <Cart />
      </CartProvider>
    </MemoryRouter>,
  );

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

test("shows an empty state with a way back to the menu", () => {
  renderCart();
  expect(screen.getByRole("heading", { name: /your cart is empty/i })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /browse the menu/i })).toHaveAttribute("href", "/");
});

test("quantity steppers update the line and the total; last minus removes the item", async () => {
  sessionStorage.setItem(
    "cart",
    JSON.stringify([
      { id: "d1", name: "Chicken Biryani", size: "half", qty: 1, price: 140, img: "" },
    ]),
  );
  const user = userEvent.setup();
  renderCart();

  const summary = screen.getByRole("complementary", { name: /order summary/i });
  expect(within(summary).getByText(/subtotal \(1 item\)/i)).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /increase quantity/i }));
  expect(within(summary).getByText(/subtotal \(2 items\)/i)).toBeInTheDocument();
  expect(within(summary).getAllByText(/280/)).not.toHaveLength(0);

  await user.click(screen.getByRole("button", { name: /decrease quantity/i }));
  await user.click(screen.getByRole("button", { name: /remove chicken biryani/i }));
  expect(screen.getByRole("heading", { name: /your cart is empty/i })).toBeInTheDocument();
});
