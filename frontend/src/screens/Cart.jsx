import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart, useDispatch, cartSummary } from "../components/ContextReducer";
import DishImage from "../components/menu/DishImage";
import { sizeLabel } from "../components/menu/sizes";
import { MAX_QTY } from "../components/menu/ItemDialog";
import { formatPrice, pluralize } from "../format";

export default function Cart() {
  const items = useCart();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { count, total } = cartSummary(items);

  const setQty = (item, qty) => dispatch({ type: "UPDATE_QTY", id: item.id, size: item.size, qty });
  const remove = (item) => dispatch({ type: "REMOVE", id: item.id, size: item.size });

  if (!items.length) {
    return (
      <div className="container">
        <div className="empty-state">
          <ShoppingBag size={44} aria-hidden />
          <h1 className="h2">Your cart is empty</h1>
          <p className="text-muted-ink">
            Pick a few dishes from the menu and they’ll show up here.
          </p>
          <Link to="/" className="btn btn-primary btn-lg">
            Browse the menu
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="page-title">Your cart</h1>
      <div className="commerce-layout">
        <section aria-label="Items in your cart">
          <ul className="line-items">
            {items.map((item) => (
              <li key={`${item.id}-${item.size}`} className="line-item">
                <DishImage src={item.img} alt="" className="line-item-img" width="80" height="80" />
                <div className="line-item-info">
                  <p className="line-item-name">{item.name}</p>
                  <p className="line-item-meta">
                    {sizeLabel(item.size)}, {formatPrice(item.price)} each
                  </p>
                  <button
                    type="button"
                    className="btn btn-link line-item-remove"
                    onClick={() => remove(item)}
                  >
                    Remove
                  </button>
                </div>
                <div className="line-item-end">
                  <div
                    className="stepper stepper-sm"
                    role="group"
                    aria-label={`Quantity of ${item.name}`}
                  >
                    <button
                      type="button"
                      className="btn btn-icon btn-outline-dark"
                      onClick={() => (item.qty > 1 ? setQty(item, item.qty - 1) : remove(item))}
                      aria-label={item.qty > 1 ? "Decrease quantity" : `Remove ${item.name}`}
                    >
                      {item.qty > 1 ? (
                        <Minus size={16} aria-hidden />
                      ) : (
                        <Trash2 size={16} aria-hidden />
                      )}
                    </button>
                    <output className="stepper-value">{item.qty}</output>
                    <button
                      type="button"
                      className="btn btn-icon btn-outline-dark"
                      onClick={() => setQty(item, item.qty + 1)}
                      disabled={item.qty >= MAX_QTY}
                      aria-label="Increase quantity"
                    >
                      <Plus size={16} aria-hidden />
                    </button>
                  </div>
                  <p className="price line-item-total">{formatPrice(item.price * item.qty)}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/" className="btn btn-link px-0 mt-2">
            Add more dishes
          </Link>
        </section>

        <aside className="summary surface" aria-label="Order summary">
          <h2 className="h3">Summary</h2>
          <dl className="summary-rows">
            <div>
              <dt>Subtotal ({pluralize(count, "item")})</dt>
              <dd className="price">{formatPrice(total)}</dd>
            </div>
            <div className="summary-total">
              <dt>Total</dt>
              <dd className="price">{formatPrice(total)}</dd>
            </div>
          </dl>
          <p className="small text-muted-ink">Pay in cash when your order arrives.</p>
          <button
            type="button"
            className="btn btn-primary btn-lg w-100 d-none d-md-block"
            onClick={() => navigate("/checkout")}
          >
            Go to checkout
          </button>
        </aside>
      </div>

      <div className="checkout-bar d-md-none">
        <button
          type="button"
          className="btn btn-primary btn-lg btn-split w-100"
          onClick={() => navigate("/checkout")}
        >
          <span>Go to checkout</span>
          <span className="price">{formatPrice(total)}</span>
        </button>
      </div>
    </div>
  );
}
