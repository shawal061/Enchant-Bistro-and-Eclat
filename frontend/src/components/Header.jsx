import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Dropdown, Offcanvas } from "react-bootstrap";
import { Menu as MenuIcon, ShoppingBag, User } from "lucide-react";
import { useAuth } from "./AuthContext";
import { useCart, cartSummary } from "./ContextReducer";
import { useToast } from "./ToastContext";
import { formatPrice } from "../format";

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Enchanté Bistro & Eclat, home">
      <img src="/logo/Clear Logo.png" alt="" width="40" height="40" />
      <span className="brand-name">Enchanté</span>
    </Link>
  );
}

export default function Header() {
  const { user, logout } = useAuth();
  const { count, total } = cartSummary(useCart());
  const navigate = useNavigate();
  const notify = useToast();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    setMenuOpen(false);
    navigate("/"); // leave protected pages first so they don't redirect to /login
    await logout();
    notify("You're logged out.");
  };

  const cartLabel = count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart, empty";

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand />

        <nav className="header-nav d-none d-md-flex" aria-label="Main">
          <NavLink to="/" end className="header-link">
            Menu
          </NavLink>
          {user && (
            <NavLink to="/orders" className="header-link">
              My orders
            </NavLink>
          )}
          {user?.isAdmin && (
            <NavLink to="/admin" className="header-link">
              Admin
            </NavLink>
          )}
        </nav>

        <div className="header-actions">
          {user ? (
            <Dropdown align="end" className="d-none d-md-block">
              <Dropdown.Toggle variant="link" className="header-account">
                <User size={18} aria-hidden />
                <span>{user.name.split(" ")[0]}</span>
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.ItemText className="small text-muted-ink">
                  Signed in as {user.name}
                </Dropdown.ItemText>
                <Dropdown.Divider />
                <Dropdown.Item as={Link} to="/orders">
                  My orders
                </Dropdown.Item>
                <Dropdown.Item onClick={handleLogout}>Log out</Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          ) : (
            <div className="d-none d-md-flex align-items-center gap-2">
              <Link to="/login" className="header-link">
                Log in
              </Link>
              <Link to="/signup" className="btn btn-outline-dark">
                Sign up
              </Link>
            </div>
          )}

          <Link to="/cart" className="btn btn-primary header-cart" aria-label={cartLabel}>
            <ShoppingBag size={18} aria-hidden />
            {count > 0 ? (
              <>
                <span className="header-cart-count">{count}</span>
                <span className="price d-none d-sm-inline">{formatPrice(total)}</span>
              </>
            ) : (
              <span className="d-none d-sm-inline">Cart</span>
            )}
          </Link>

          <button
            type="button"
            className="btn btn-icon btn-outline-dark d-md-none"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <MenuIcon size={20} aria-hidden />
          </button>
        </div>
      </div>

      <Offcanvas
        show={menuOpen}
        onHide={() => setMenuOpen(false)}
        placement="end"
        className="mobile-menu"
      >
        <Offcanvas.Header closeButton>
          <Offcanvas.Title as="div">
            {user ? `Hi, ${user.name.split(" ")[0]}` : "Enchanté Bistro & Eclat"}
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <nav aria-label="Mobile">
            <ul className="mobile-menu-list" onClick={() => setMenuOpen(false)}>
              <li>
                <NavLink to="/" end>
                  Menu
                </NavLink>
              </li>
              <li>
                <NavLink to="/cart">Cart{count ? ` (${count})` : ""}</NavLink>
              </li>
              {user && (
                <li>
                  <NavLink to="/orders">My orders</NavLink>
                </li>
              )}
              {user?.isAdmin && (
                <li>
                  <NavLink to="/admin">Admin</NavLink>
                </li>
              )}
            </ul>
          </nav>
          <div className="mobile-menu-footer">
            {user ? (
              <button type="button" className="btn btn-outline-dark w-100" onClick={handleLogout}>
                Log out
              </button>
            ) : (
              <div className="d-grid gap-2">
                <Link to="/signup" className="btn btn-primary" onClick={() => setMenuOpen(false)}>
                  Sign up
                </Link>
                <Link
                  to="/login"
                  className="btn btn-outline-dark"
                  onClick={() => setMenuOpen(false)}
                >
                  Log in
                </Link>
              </div>
            )}
          </div>
        </Offcanvas.Body>
      </Offcanvas>
    </header>
  );
}
