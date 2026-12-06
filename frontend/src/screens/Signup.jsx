import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Alert } from "react-bootstrap";
import { Check, Circle } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../components/AuthContext";
import { useToast } from "../components/ToastContext";
import AuthLayout from "../components/AuthLayout";
import PasswordInput from "../components/PasswordInput";

// Same rules as the server (backend/routes/auth.js)
const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "A letter", test: (p) => /[A-Za-z]/.test(p) },
  { label: "A number", test: (p) => /\d/.test(p) },
];

export default function Signup() {
  const [form, setForm] = useState({ name: "", email: "", password: "", location: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notify = useToast();
  const from = location.state?.from || "/";

  const onChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const passwordOk = PASSWORD_RULES.every((rule) => rule.test(form.password));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!passwordOk) {
      setError("Choose a password that meets all three rules.");
      document.getElementById("password")?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const json = await api("/createuser", { method: "POST", body: form });
      setUser(json.user);
      notify(`Welcome, ${json.user.name.split(" ")[0]}. Your account is ready.`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create an account"
      intro="Order in a few taps and keep track of every delivery."
    >
      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="name" className="form-label">
            Your name
          </label>
          <input
            id="name"
            name="name"
            className="form-control"
            autoComplete="name"
            required
            minLength={3}
            maxLength={60}
            value={form.name}
            onChange={onChange}
          />
        </div>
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
            value={form.email}
            onChange={onChange}
          />
        </div>
        <div className="mb-3">
          <label htmlFor="password" className="form-label">
            Password
          </label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            required
            value={form.password}
            onChange={onChange}
            aria-describedby="password-rules"
          />
          <ul id="password-rules" className="password-rules" aria-live="polite">
            {PASSWORD_RULES.map((rule) => {
              const ok = rule.test(form.password);
              return (
                <li key={rule.label} className={ok ? "is-met" : ""}>
                  {ok ? <Check size={14} aria-hidden /> : <Circle size={10} aria-hidden />}
                  <span>
                    {rule.label}
                    <span className="visually-hidden">{ok ? " (done)" : " (not yet)"}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="mb-4">
          <label htmlFor="location" className="form-label">
            Area
          </label>
          <input
            id="location"
            name="location"
            className="form-control"
            autoComplete="address-level2"
            placeholder="e.g. Nasirabad, Chattogram"
            required
            value={form.location}
            onChange={onChange}
          />
        </div>
        <button type="submit" className="btn btn-primary btn-lg w-100" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-4 mb-0">
        Already have an account?{" "}
        <Link to="/login" state={location.state}>
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
