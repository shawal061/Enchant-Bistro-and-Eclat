import { Link } from "react-router-dom";

// Contact details below are placeholders until the restaurant provides real
// ones (see TODO-OWNER.md).
export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <img src="/logo/Clear Logo.png" alt="" width="56" height="56" />
          <div>
            <p className="footer-name">Enchanté Bistro &amp; Eclat</p>
            <p className="text-muted-ink mb-0">Biryani, starters and pizza, cooked to order.</p>
          </div>
        </div>

        <nav aria-label="Footer" className="footer-links">
          <Link to="/">Menu</Link>
          <Link to="/orders">My orders</Link>
          <Link to="/cart">Cart</Link>
        </nav>

        <address className="footer-contact">
          <a href="tel:+0123456788">+01 234 567 88</a>
          <a href="mailto:info@example.com">info@example.com</a>
        </address>
      </div>
      <div className="container footer-legal">
        <small>© {new Date().getFullYear()} Enchanté Bistro &amp; Eclat</small>
      </div>
    </footer>
  );
}
