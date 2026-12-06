import { Link } from "react-router-dom";
import { useCart, cartSummary } from "../ContextReducer";
import { formatPrice, pluralize } from "../../format";

// Phones only: a floating "View cart" bar once something is in the cart
export default function CartBar() {
  const { count, total } = cartSummary(useCart());
  if (!count) return null;
  return (
    <div className="cart-bar d-md-none">
      <Link to="/cart" className="btn btn-primary btn-lg btn-split w-100">
        <span>View cart ({pluralize(count, "item")})</span>
        <span className="price">{formatPrice(total)}</span>
      </Link>
    </div>
  );
}
