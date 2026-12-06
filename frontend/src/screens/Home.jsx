import { useEffect, useMemo, useState } from "react";
import { Search, X, UtensilsCrossed } from "lucide-react";
import { api } from "../api";
import { useDispatch } from "../components/ContextReducer";
import { useToast } from "../components/ToastContext";
import MenuItem from "../components/menu/MenuItem";
import ItemDialog from "../components/menu/ItemDialog";
import CategoryNav, { sectionId } from "../components/menu/CategoryNav";
import CartBar from "../components/menu/CartBar";
import { sizeLabel, sizesOf } from "../components/menu/sizes";

function MenuSkeleton() {
  return (
    <div className="dish-grid" aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="dish dish-skeleton">
          <div className="dish-text">
            <span className="skeleton-line w-50" />
            <span className="skeleton-line" />
            <span className="skeleton-line w-25" />
          </div>
          <span className="skeleton-block" />
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [openItem, setOpenItem] = useState(null);
  const dispatch = useDispatch();
  const notify = useToast();

  const loadMenu = async () => {
    setLoading(true);
    setError("");
    try {
      const [menuItems, menuCategories] = await api("/foodData");
      setItems(menuItems);
      setCategories(menuCategories.map((c) => c.CategoryName));
    } catch {
      setError("The menu didn't load. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const query = search.trim().toLowerCase();
  const sections = useMemo(
    () =>
      categories
        .map((name) => ({
          name,
          dishes: items.filter(
            (item) =>
              item.CategoryName === name &&
              (!query ||
                item.name.toLowerCase().includes(query) ||
                (item.description || "").toLowerCase().includes(query)),
          ),
        }))
        .filter((section) => section.dishes.length > 0),
    [categories, items, query],
  );

  const addToCart = ({ item, size, qty, unitPrice }) => {
    dispatch({
      type: "ADD",
      id: item._id,
      name: item.name,
      size,
      qty,
      price: unitPrice,
      img: item.img,
    });
    setOpenItem(null);
    const sizeText = sizesOf(item).length > 1 ? ` (${sizeLabel(size)})` : "";
    notify(`Added ${qty} × ${item.name}${sizeText} to your cart.`);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <h1 className="hero-title">Enchanté Bistro &amp; Eclat</h1>
            <p className="hero-lede">
              Biryani, starters and stone-baked pizza from our kitchen in Chattogram, delivered to
              your door.
            </p>
            <ul className="hero-facts">
              <li>Cash on delivery</li>
              <li>Pick your spot on the map at checkout</li>
            </ul>
          </div>
          <div className="hero-media">
            <img
              src="/images/hero-biryani.avif"
              alt="Chicken biryani with lime and coriander"
              width="626"
              height="626"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      <div className="container menu-toolbar">
        <label htmlFor="menu-search" className="visually-hidden">
          Search the menu
        </label>
        <div className="search-field">
          <Search size={18} aria-hidden className="search-icon" />
          <input
            id="menu-search"
            type="search"
            className="form-control"
            placeholder="Search dishes, e.g. biryani"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoComplete="off"
          />
          {search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} aria-hidden />
            </button>
          )}
        </div>
      </div>

      {!loading && !error && <CategoryNav categories={sections.map((s) => s.name)} />}

      <div className="container menu">
        {loading && <MenuSkeleton />}

        {!loading && error && (
          <div className="empty-state" role="alert">
            <UtensilsCrossed size={40} aria-hidden />
            <h2 className="h3">Menu unavailable</h2>
            <p className="text-muted-ink">{error}</p>
            <button type="button" className="btn btn-ink" onClick={loadMenu}>
              Try again
            </button>
          </div>
        )}

        {!loading && !error && sections.length === 0 && (
          <div className="empty-state">
            <Search size={40} aria-hidden />
            <h2 className="h3">
              {query ? `No dishes match "${search.trim()}"` : "The menu is empty"}
            </h2>
            {query && (
              <>
                <p className="text-muted-ink">Try a shorter word, or browse the full menu.</p>
                <button type="button" className="btn btn-ink" onClick={() => setSearch("")}>
                  Show the full menu
                </button>
              </>
            )}
          </div>
        )}

        {!loading &&
          !error &&
          sections.map((section) => (
            <section
              key={section.name}
              id={sectionId(section.name)}
              data-category={section.name}
              className="menu-section"
              aria-labelledby={`${sectionId(section.name)}-title`}
            >
              <h2
                id={`${sectionId(section.name)}-title`}
                className="menu-section-title"
                tabIndex={-1}
              >
                {section.name}
              </h2>
              <div className="dish-grid">
                {section.dishes.map((item) => (
                  <MenuItem key={item._id} item={item} onOpen={setOpenItem} />
                ))}
              </div>
            </section>
          ))}
      </div>

      {openItem && (
        <ItemDialog
          key={openItem._id}
          item={openItem}
          onClose={() => setOpenItem(null)}
          onAdd={addToCart}
        />
      )}
      <CartBar />
    </>
  );
}
