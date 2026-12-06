import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert, Badge, Button, Form, Modal, Spinner, Tab, Table, Tabs } from "react-bootstrap";
import { api } from "../api";
import { useAuth } from "../components/AuthContext";
import { STATUS_LABELS, STATUS_STYLES } from "../orderStatus";
import { formatPrice } from "../format";

const EMPTY_ITEM = {
  CategoryName: "",
  name: "",
  img: "",
  description: "",
  sizes: [{ size: "regular", price: "" }],
};

// Menu items store prices as options: [{ half: "130", full: "220" }]
const toForm = (item) => ({
  ...item,
  sizes: Object.entries((item.options && item.options[0]) || {}).map(([size, price]) => ({
    size,
    price,
  })),
});
const toPayload = ({ CategoryName, name, img, description, sizes }) => ({
  CategoryName,
  name,
  img,
  description,
  options: [
    Object.fromEntries(sizes.filter((s) => s.size.trim()).map((s) => [s.size.trim(), s.price])),
  ],
});

function OrdersTab({ onError }) {
  const [orders, setOrders] = useState(null);
  const [statuses, setStatuses] = useState([]);
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await api(`/admin/orders${filter ? `?status=${filter}` : ""}`);
      setOrders(data.orders);
      setStatuses(data.statuses);
    } catch (error) {
      onError(error.message);
    }
  }, [filter, onError]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (orderId, status) => {
    try {
      const { order } = await api(`/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: { status },
      });
      setOrders((current) =>
        current.map((o) => (o._id === orderId ? { ...o, status: order.status } : o)),
      );
    } catch (error) {
      onError(error.message);
    }
  };

  if (!orders) return <Spinner animation="border" className="m-4" />;

  return (
    <>
      <Form.Select
        className="my-3 admin-filter"
        aria-label="Filter orders by status"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      >
        <option value="">All statuses</option>
        {statuses.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s] || s}
          </option>
        ))}
      </Form.Select>
      {orders.length === 0 ? (
        <p className="text-muted-ink">No orders with this status.</p>
      ) : (
        <Table responsive hover className="admin-table align-middle">
          <thead>
            <tr>
              <th>Date</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Deliver to</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order._id}>
                <td>{new Date(order.date).toLocaleString()}</td>
                <td>
                  {order.userId ? order.userId.name : "(deleted user)"}
                  <div className="small text-muted-ink">
                    {order.phone} {order.email}
                  </div>
                </td>
                <td>
                  {order.items.map((item, i) => (
                    <div key={i}>
                      {item.qty} × {item.name} ({item.size})
                    </div>
                  ))}
                </td>
                <td className="price">{formatPrice(order.totalPrice)}</td>
                <td className="small">{order.address}</td>
                <td>
                  <Badge bg={STATUS_STYLES[order.status || "placed"]} className="mb-1">
                    {STATUS_LABELS[order.status || "placed"]}
                  </Badge>
                  <Form.Select
                    size="sm"
                    value={order.status || "placed"}
                    onChange={(e) => changeStatus(order._id, e.target.value)}
                    aria-label="Change status"
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s] || s}
                      </option>
                    ))}
                  </Form.Select>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}

function MenuTab({ onError }) {
  const [items, setItems] = useState(null);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null); // form state, or null when closed
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api("/admin/menu");
      setItems(data.items);
      setCategories(data.categories.map((c) => c.CategoryName));
    } catch (error) {
      onError(error.message);
    }
  }, [onError]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = toPayload(editing);
      if (editing._id) {
        await api(`/admin/menu/${editing._id}`, { method: "PUT", body });
      } else {
        await api("/admin/menu", { method: "POST", body });
      }
      setEditing(null);
      await load();
    } catch (error) {
      onError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    try {
      await api(`/admin/menu/${item._id}`, { method: "DELETE" });
      setItems((current) => current.filter((i) => i._id !== item._id));
    } catch (error) {
      onError(error.message);
    }
  };

  const setField = (field, value) => setEditing((current) => ({ ...current, [field]: value }));
  const setSize = (index, field, value) =>
    setEditing((current) => ({
      ...current,
      sizes: current.sizes.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    }));

  if (!items) return <Spinner animation="border" className="m-4" />;

  return (
    <>
      <Button
        className="my-3"
        variant="primary"
        onClick={() => setEditing({ ...EMPTY_ITEM, sizes: [...EMPTY_ITEM.sizes] })}
      >
        Add menu item
      </Button>
      <Table responsive hover className="admin-table align-middle">
        <thead>
          <tr>
            <th>Name</th>
            <th>Category</th>
            <th>Prices</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item._id}>
              <td>{item.name}</td>
              <td>{item.CategoryName}</td>
              <td>
                {Object.entries((item.options && item.options[0]) || {})
                  .map(([size, price]) => `${size}: ${formatPrice(price)}`)
                  .join(", ")}
              </td>
              <td className="text-end text-nowrap">
                <Button
                  size="sm"
                  variant="outline-dark"
                  className="me-2"
                  onClick={() => setEditing(toForm(item))}
                >
                  Edit
                </Button>
                <Button size="sm" variant="outline-danger" onClick={() => remove(item)}>
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      <Modal show={Boolean(editing)} onHide={() => setEditing(null)} size="lg" fullscreen="sm-down">
        {editing && (
          <Form onSubmit={save}>
            <Modal.Header closeButton>
              <Modal.Title>{editing._id ? "Edit menu item" : "New menu item"}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <Form.Group className="mb-3" controlId="item-name">
                <Form.Label>Name</Form.Label>
                <Form.Control
                  required
                  value={editing.name}
                  onChange={(e) => setField("name", e.target.value)}
                />
              </Form.Group>
              <Form.Group className="mb-3" controlId="item-category">
                <Form.Label>Category</Form.Label>
                <Form.Control
                  required
                  list="category-list"
                  value={editing.CategoryName}
                  onChange={(e) => setField("CategoryName", e.target.value)}
                />
                <datalist id="category-list">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                <Form.Text>Pick an existing category or type a new one.</Form.Text>
              </Form.Group>
              <Form.Group className="mb-3" controlId="item-img">
                <Form.Label>Image URL</Form.Label>
                <Form.Control
                  type="url"
                  value={editing.img}
                  onChange={(e) => setField("img", e.target.value)}
                />
              </Form.Group>
              <Form.Group className="mb-3" controlId="item-description">
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={editing.description}
                  onChange={(e) => setField("description", e.target.value)}
                />
              </Form.Group>
              <Form.Label>Sizes and prices</Form.Label>
              {editing.sizes.map((s, i) => (
                <div className="d-flex gap-2 mb-2" key={i}>
                  <Form.Control
                    placeholder="Size (e.g. half)"
                    value={s.size}
                    required
                    onChange={(e) => setSize(i, "size", e.target.value)}
                    aria-label="Size"
                  />
                  <Form.Control
                    placeholder="Price"
                    type="number"
                    min="0"
                    step="1"
                    value={s.price}
                    required
                    onChange={(e) => setSize(i, "price", e.target.value)}
                    aria-label="Price"
                  />
                  <Button
                    variant="outline-danger"
                    disabled={editing.sizes.length === 1}
                    onClick={() =>
                      setField(
                        "sizes",
                        editing.sizes.filter((_, j) => j !== i),
                      )
                    }
                  >
                    ×
                  </Button>
                </div>
              ))}
              <Button
                size="sm"
                variant="outline-secondary"
                onClick={() => setField("sizes", [...editing.sizes, { size: "", price: "" }])}
              >
                Add size
              </Button>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="outline-dark" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </Modal.Footer>
          </Form>
        )}
      </Modal>
    </>
  );
}

export default function Admin() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [loading, user, navigate]);

  if (loading || !user) return <Spinner animation="border" className="m-5" />;

  if (!user.isAdmin) {
    return (
      <div className="container">
        <div className="empty-state">
          <h1 className="h2">Admins only</h1>
          <p className="text-muted-ink">
            This page is for restaurant staff. Your account doesn’t have access.
          </p>
          <Link to="/" className="btn btn-primary">
            Go to the menu
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page admin-page">
      <h1 className="page-title">Admin</h1>
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      <Tabs defaultActiveKey="orders" className="mb-2 admin-tabs">
        <Tab eventKey="orders" title="Orders">
          <OrdersTab onError={setError} />
        </Tab>
        <Tab eventKey="menu" title="Menu">
          <MenuTab onError={setError} />
        </Tab>
      </Tabs>
    </div>
  );
}
