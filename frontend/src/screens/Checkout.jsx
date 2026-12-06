import { lazy, Suspense, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Alert, Spinner } from "react-bootstrap";
import { Banknote, CreditCard } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../components/AuthContext";
import { useCart, useDispatch, cartSummary } from "../components/ContextReducer";
import { useToast } from "../components/ToastContext";
import { sizeLabel } from "../components/menu/sizes";
import { formatPrice, pluralize } from "../format";

// Leaflet is only downloaded when the checkout opens
const DeliveryMap = lazy(() => import("../components/checkout/DeliveryMap"));

const PHONE_RE = /^\+?[\d\s\-()]{6,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate({ address, phone, email }) {
  const errors = {};
  if (!address.trim()) errors.address = "Enter the delivery address, or tap the map.";
  if (!PHONE_RE.test(phone.trim()))
    errors.phone = "Enter a phone number the rider can call, e.g. 01700 000000.";
  if (!EMAIL_RE.test(email.trim())) errors.email = "Enter an email address, e.g. name@example.com.";
  return errors;
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      {children}
      {hint && !error && (
        <div id={`${id}-hint`} className="form-text">
          {hint}
        </div>
      )}
      {error && (
        <div id={`${id}-error`} className="invalid-feedback d-block">
          {error}
        </div>
      )}
    </div>
  );
}

export default function Checkout() {
  const items = useCart();
  const dispatch = useDispatch();
  const { user, loading: authLoading, setUser } = useAuth();
  const navigate = useNavigate();
  const notify = useToast();
  const { count, total } = cartSummary(items);

  const [form, setForm] = useState({ address: "", phone: "", email: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false); // cart is cleared on success; don't bounce to /cart

  // Prefill the account email once known
  useEffect(() => {
    if (user?.email) setForm((f) => (f.email ? f : { ...f, email: user.email }));
  }, [user]);

  if (authLoading) return <Spinner animation="border" className="m-5" role="status" />;
  if (!user)
    return <Navigate to="/login" replace state={{ from: "/checkout", reason: "checkout" }} />;
  if (!items.length && !placed) return <Navigate to="/cart" replace />;

  const update = (field) => (event) => {
    setForm((f) => ({ ...f, [field]: event.target.value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const inputProps = (field) => ({
    id: field,
    value: form[field],
    onChange: update(field),
    className: `form-control ${errors[field] ? "is-invalid" : ""}`,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `${field}-error` : `${field}-hint`,
  });

  const submit = async (event) => {
    event.preventDefault();
    setServerError("");
    const found = validate(form);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await api("/save-order", {
        method: "POST",
        body: {
          items: items.map(({ id, name, size, qty }) => ({ id, name, size, qty })),
          address: form.address.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          paymentMethod: "cash",
        },
      });
      setPlaced(true);
      dispatch({ type: "CLEAR" });
      notify("Order placed. Pay the rider in cash when it arrives.");
      navigate("/orders", { state: { justOrdered: true } });
    } catch (error) {
      if (error.status === 401) {
        setUser(null);
        navigate("/login", { state: { from: "/checkout", reason: "expired" } });
        return;
      }
      setServerError(error.message || "Your order wasn't placed. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const placeOrderLabel = submitting ? "Placing order…" : "Place order";

  return (
    <div className="container page">
      <h1 className="page-title">Checkout</h1>
      <form className="commerce-layout" onSubmit={submit} noValidate>
        <div>
          {serverError && (
            <Alert variant="danger" role="alert">
              {serverError}
            </Alert>
          )}

          <section className="checkout-step surface" aria-labelledby="step-delivery">
            <h2 id="step-delivery" className="checkout-step-title">
              Delivery address
            </h2>
            <Suspense fallback={<div className="delivery-map-canvas map-loading" aria-hidden />}>
              <DeliveryMap
                onAddress={(address) => {
                  setForm((f) => ({ ...f, address }));
                  setErrors((e) => ({ ...e, address: undefined }));
                }}
              />
            </Suspense>
            <Field
              id="address"
              label="Address"
              error={errors.address}
              hint="House, road and area. The rider will see exactly what you write here."
            >
              <textarea rows={3} autoComplete="street-address" {...inputProps("address")} />
            </Field>
          </section>

          <section className="checkout-step surface" aria-labelledby="step-contact">
            <h2 id="step-contact" className="checkout-step-title">
              Contact details
            </h2>
            <div className="row g-3">
              <div className="col-sm-6">
                <Field
                  id="phone"
                  label="Phone number"
                  error={errors.phone}
                  hint="The rider calls this number on arrival."
                >
                  <input type="tel" inputMode="tel" autoComplete="tel" {...inputProps("phone")} />
                </Field>
              </div>
              <div className="col-sm-6">
                <Field
                  id="email"
                  label="Email"
                  error={errors.email}
                  hint="For your order confirmation."
                >
                  <input type="email" autoComplete="email" {...inputProps("email")} />
                </Field>
              </div>
            </div>
          </section>

          <section className="checkout-step surface" aria-labelledby="step-payment">
            <h2 id="step-payment" className="checkout-step-title">
              Payment
            </h2>
            <div className="option-list" role="radiogroup" aria-labelledby="step-payment">
              <label className="option is-selected">
                <input
                  type="radio"
                  name="payment"
                  value="cash"
                  defaultChecked
                  className="form-check-input mt-0"
                />
                <Banknote size={20} aria-hidden />
                <span className="option-name">Cash on delivery</span>
              </label>
              <label className="option is-disabled">
                <input
                  type="radio"
                  name="payment"
                  value="card"
                  disabled
                  className="form-check-input mt-0"
                />
                <CreditCard size={20} aria-hidden />
                <span className="option-name">Card or PayPal</span>
                <span className="small text-muted-ink">Coming soon</span>
              </label>
            </div>
          </section>
        </div>

        <aside className="summary surface" aria-label="Order summary">
          <h2 className="h3">Your order</h2>
          <ul className="summary-items">
            {items.map((item) => (
              <li key={`${item.id}-${item.size}`}>
                <span>
                  {item.qty} × {item.name}
                  <span className="d-block small text-muted-ink">{sizeLabel(item.size)}</span>
                </span>
                <span className="price">{formatPrice(item.price * item.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="summary-rows">
            <div className="summary-total">
              <dt>Total ({pluralize(count, "item")})</dt>
              <dd className="price">{formatPrice(total)}</dd>
            </div>
          </dl>
          <button
            type="submit"
            className="btn btn-primary btn-lg w-100 d-none d-md-block"
            disabled={submitting}
          >
            {placeOrderLabel}
          </button>
          <Link to="/cart" className="btn btn-link w-100 mt-1">
            Edit cart
          </Link>
        </aside>

        <div className="checkout-bar d-md-none">
          <button
            type="submit"
            className="btn btn-primary btn-lg btn-split w-100"
            disabled={submitting}
          >
            <span>{placeOrderLabel}</span>
            <span className="price">{formatPrice(total)}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
