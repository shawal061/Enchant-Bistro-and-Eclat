import { useEffect, useState } from "react";
import Navbar from "./../components/Navbar";
import Footer from "../components/Footer";
import Cards from "../components/Cards";
import Carousels from "../components/Carousels";
import Spinner from "react-bootstrap/Spinner";
import { api } from "../api";

export default function Home() {
  const [search, setSearch] = useState("");
  const [foodItem, setFoodItem] = useState([]);
  const [foodCat, setFoodCat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/foodData");
      setFoodItem(data[0]);
      setFoodCat(data[1]);
    } catch (err) {
      console.error("Error fetching food data:", err);
      setError("We couldn't load the menu. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const query = search.trim().toLowerCase();
  const matches = (item) => item.name.toLowerCase().includes(query);
  const itemsIn = (category) =>
    foodItem.filter((item) => item.CategoryName === category && matches(item));
  const visibleCategories = foodCat.filter((cat) => itemsIn(cat.CategoryName).length > 0);

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div>
      <Navbar />

      <div style={{ marginTop: "5px" }}>
        <Carousels search={search} setSearch={setSearch} />

        {/* Display filtered cards based on search */}
        <div className="container">
          {loading && (
            <div className="d-flex justify-content-center my-5">
              <Spinner animation="border" role="status">
                <span className="visually-hidden">Loading menu…</span>
              </Spinner>
            </div>
          )}

          {!loading && error && (
            <div className="alert alert-danger my-4 d-flex justify-content-between align-items-center">
              <span>{error}</span>
              <button type="button" className="btn btn-outline-danger btn-sm" onClick={loadData}>
                Try again
              </button>
            </div>
          )}

          {!loading && !error && visibleCategories.length === 0 && (
            <p className="text-center text-muted my-5">
              {query ? `No dishes match "${search.trim()}".` : "The menu is empty right now."}
            </p>
          )}

          {!loading &&
            !error &&
            visibleCategories.map((data) => (
              <div key={data._id} className="row mb-3">
                <div className="fs-3 m-3">{data.CategoryName}</div>
                <hr />
                {itemsIn(data.CategoryName).map((filterItems) => (
                  <div key={filterItems._id} className="col-12 col-md-6 col-lg-3">
                    <Cards
                      _id={filterItems._id}
                      foodName={filterItems.name}
                      options={filterItems.options[0]}
                      imgSrc={filterItems.img}
                      desc={filterItems.description}
                    />
                  </div>
                ))}
              </div>
            ))}
        </div>
      </div>

      <Footer />
    </div>
  );
}
