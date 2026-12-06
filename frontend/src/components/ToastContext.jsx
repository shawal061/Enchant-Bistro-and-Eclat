import { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

const ToastContext = createContext(() => {});

// Short confirmations ("Added to cart", "Order placed") and errors, announced
// to screen readers. Replaces window.alert().
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((all) => all.filter((t) => t.id !== id)), []);

  const notify = useCallback(
    (message, { variant = "success", duration = 3500 } = {}) => {
      const id = nextId.current++;
      setToasts((all) => [...all.slice(-2), { id, message, variant }]);
      window.setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <div key={t.id} className={`app-toast app-toast-${t.variant}`} role="status">
            {t.variant === "danger" ? (
              <AlertCircle size={20} aria-hidden />
            ) : (
              <CheckCircle2 size={20} aria-hidden />
            )}
            <span>{t.message}</span>
            <button
              type="button"
              className="app-toast-close"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss"
            >
              <X size={16} aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
