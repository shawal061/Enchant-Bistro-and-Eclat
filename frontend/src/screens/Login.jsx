import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Alert } from "react-bootstrap";
import { api } from "../api";
import { useAuth } from "../components/AuthContext";
import { useToast } from "../components/ToastContext";
import AuthLayout from "../components/AuthLayout";
import PasswordInput from "../components/PasswordInput";

const REASONS = {
  checkout: "Log in to place your order. Your cart is saved.",
  expired: "Your session ended. Log in again to continue.",
  orders: "Log in to see your orders.",
};

export default function Login() {
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notify = useToast();
  const from = location.state?.from || "/";
  const reason = REASONS[location.state?.reason];

  const onChange = (event) =>
    setCredentials({ ...credentials, [event.target.name]: event.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const json = await api("/loginuser", { method: "POST", body: credentials });
      setUser(json.user);
      notify(`Welcome back, ${json.user.name.split(" ")[0]}.`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Log in"
      intro={reason || "Welcome back. Log in to order and track your deliveries."}
    >
      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="email" className="form-label">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className="form-control"
            autoComplete="email"
            required
            value={credentials.email}
            onChange={onChange}
          />
        </div>
        <div className="mb-4">
          <label htmlFor="password" className="form-label">
            Password
          </label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            required
            value={credentials.password}
            onChange={onChange}
          />
        </div>
        <button type="submit" className="btn btn-primary btn-lg w-100" disabled={submitting}>
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="mt-4 mb-0">
        New here?{" "}
        <Link to="/signup" state={location.state}>
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
