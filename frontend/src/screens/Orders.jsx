import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Spinner } from "react-bootstrap";
import { ReceiptText } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../components/AuthContext";
import { useToast } from "../components/ToastContext";
import { sizeLabel } from "../components/menu/sizes";
import { STATUS_LABELS, STATUS_STEPS, statusTone } from "../orderStatus";
import { formatPrice } from "../format";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function OrderProgress({ status }) {
  if (status === "cancelled") return null;
  const current = STATUS_STEPS.indexOf(status || "placed");
  return (
    <ol className="order-progress" aria-label="Order progress">
      {STATUS_STEPS.map((step, i) => (
        <li
          key={step}
          className={
            i < current || status === "delivered" ? "is-done" : i === current ? "is-current" : ""
          }
          aria-current={i === current ? "step" : undefined}
        >
          {STATUS_LABELS[step]}
        </li>
      ))}
    </ol>
  );
}

export default function Orders() {
  const { user, loading: authLoading, setUser } = useAuth();
  const notify = useToast();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const [reordering, setReordering] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setOrders(await api("/order-history"));
    } catch (err) {
      if (err.status === 401) setUser(null);
      else setError("Your orders didn't load. Check your connection and try again.");
    }
  }, [setUser]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (authLoading) return <Spinner animation="border" className="m-5" role="status" />;
  if (!user) return <Navigate to="/login" replace state={{ from: "/orders", reason: "orders" }} />;

  const reorder = async (order) => {
    setReordering(order._id);
    try {
      const res = await api("/reorder", { method: "POST", body: { orderId: order._id } });
      notify(`Ordered again for ${formatPrice(res.totalPrice)}. Pay the rider in cash.`);
      await load();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      notify(err.status === 400 ? err.message : "That order wasn't placed. Try again.", {
        variant: "danger",
      });
    } finally {
      setReordering(null);
    }
  };

  return (
    <div className="container page orders-page">
      <h1 className="page-title">My orders</h1>

      {error && (
        <div className="empty-state" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-ink" onClick={load}>
            Try again
          </button>
        </div>
      )}

      {!error && orders === null && <Spinner animation="border" role="status" />}

      {!error && orders?.length === 0 && (
        <div className="empty-state">
          <ReceiptText size={44} aria-hidden />
          <h2 className="h3">No orders yet</h2>
          <p className="text-muted-ink">When you place an order, you can follow it here.</p>
          <Link to="/" className="btn btn-primary btn-lg">
            Browse the menu
          </Link>
        </div>
      )}

      {orders?.length > 0 && (
        <ul className="order-list">
          {orders.map((order) => (
            <li key={order._id} className="order-card surface">
              <div className="order-head">
                <p className="order-date">{dateFormat.format(new Date(order.date))}</p>
                <span className={`status-pill status-${statusTone(order.status)}`}>
                  {STATUS_LABELS[order.status || "placed"] || order.status}
                </span>
              </div>
              <OrderProgress status={order.status} />
              <ul className="order-items">
                {order.items.map((item, i) => (
                  <li key={i}>
                    <span>
                      {item.qty} × {item.name} ({sizeLabel(item.size || "regular")})
                    </span>
                    <span className="price">{formatPrice(item.price * item.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="order-foot">
                <div>
                  <p className="price fs-5 mb-1">{formatPrice(order.totalPrice)}</p>
                  <p className="order-address">{order.address}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  onClick={() => reorder(order)}
                  disabled={reordering === order._id}
                >
                  {reordering === order._id ? "Ordering…" : "Order again"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
