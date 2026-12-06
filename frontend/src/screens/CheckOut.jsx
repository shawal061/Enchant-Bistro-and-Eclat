import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useCart, useDispatch } from "../components/ContextReducer";
import { useNavigate } from "react-router-dom";
import Spinner from "react-bootstrap/Spinner";
import { api } from "../api";
import { useAuth } from "../components/AuthContext";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Leaflet's default marker images, bundled from the installed leaflet package
// (they used to load from a CDN copy of an older Leaflet version).
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Nominatim (OpenStreetMap's free geocoder) allows at most 1 request per
// second, so lookups wait until the user stops clicking for a moment.
const GEOCODE_DELAY_MS = 1000;

// Marker that moves to wherever the user clicks on the map
function LocationMarker({ position, onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return position ? <Marker position={position} /> : null;
}

export default function CheckOut({ showModal, handleClose }) {
  const cartItems = useCart();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { setUser } = useAuth();

  // Calculate total price
  const totalPrice = cartItems.reduce((total, item) => total + item.price * item.qty, 0);

  // Address, contact, email state
  const [manualAddress, setManualAddress] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");

  // Location and selected address state
  const [location, setLocation] = useState([22.366393, 91.822945]); // Default location (2no. Gate)
  const [selectedAddress, setSelectedAddress] = useState(""); // To store human-readable address
  const [loading, setLoading] = useState(false); // State for loading indicator
  const [showAlert, setShowAlert] = useState(false); // State for alert visibility
  const [alertMessage, setAlertMessage] = useState(""); // State for alert message
  const [alertType, setAlertType] = useState("danger"); // 'success' or 'danger'

  // Reverse geocoding: turn the clicked map point into an address
  const [lookingUp, setLookingUp] = useState(false);
  const geocodeTimer = useRef(null);
  const geocodeRequest = useRef(null);

  const fetchAddress = (lat, lng) => {
    clearTimeout(geocodeTimer.current);
    if (geocodeRequest.current) geocodeRequest.current.abort(); // ignore stale answers
    setLookingUp(true);
    geocodeTimer.current = setTimeout(async () => {
      const controller = new AbortController();
      geocodeRequest.current = controller;
      try {
        const params = new URLSearchParams({
          format: "json",
          lat,
          lon: lng,
          zoom: "18",
          "accept-language": navigator.language || "en",
        });
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
          signal: controller.signal,
        });
        const data = await response.json();
        setSelectedAddress(data.display_name || "");
      } catch (error) {
        if (error.name !== "AbortError") console.error("Error fetching address:", error);
      } finally {
        if (geocodeRequest.current === controller) setLookingUp(false);
      }
    }, GEOCODE_DELAY_MS);
  };

  // Cancel a pending lookup if the checkout closes
  useEffect(
    () => () => {
      clearTimeout(geocodeTimer.current);
      if (geocodeRequest.current) geocodeRequest.current.abort();
    },
    [],
  );

  const [paymentMethod, setPaymentMethod] = useState("cash");

  const handleConfirmAndPay = async () => {
    setShowAlert(false);

    // Validation checks for required fields (the server checks them too)
    if (!contact || !email || (!manualAddress && !selectedAddress)) {
      setAlertType("danger");
      setAlertMessage("Please fill in all required fields: Contact, Email, and Address.");
      setShowAlert(true);
      return;
    }

    setLoading(true);
    try {
      // The server identifies the user from the session cookie and
      // prices the items itself; we only send what was ordered and where to.
      await api("/save-order", {
        method: "POST",
        body: {
          items: cartItems.map(({ id, name, size, qty }) => ({ id, name, size, qty })),
          address: selectedAddress || manualAddress,
          phone: contact,
          email,
          paymentMethod,
        },
      });
      setAlertType("success");
      setAlertMessage("Your order has been placed! Pay the rider on delivery.");
      setShowAlert(true);

      // Clear the cart only once the order is actually saved
      sessionStorage.removeItem("cart");
      dispatch({ type: "CLEAR" });
      setTimeout(() => {
        handleClose();
        navigate("/order-history");
      }, 1500);
    } catch (error) {
      console.error("Error placing order:", error);
      if (error.status === 401) {
        setUser(null);
        handleClose();
        navigate("/login");
        return;
      }
      setAlertType("danger");
      setAlertMessage(error.message || "There was an error placing your order. Please try again.");
      setShowAlert(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`modal ${showModal ? "d-block" : "d-none"}`}
      tabIndex="-1"
      style={{ maxHeight: "90vh", overflowY: "auto" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Checkout Summary</h5>
            <button type="button" className="btn-close" onClick={handleClose}></button>
          </div>
          <div className="modal-body">
            <h6>Your Cart</h6>
            <ul className="list-group mb-3">
              {cartItems.map((item) => (
                <li
                  key={`${item.id}-${item.size}`}
                  className="list-group-item d-flex justify-content-between align-items-center"
                >
                  {item.name} ({item.size}, x{item.qty})<span>${item.price * item.qty}</span>
                </li>
              ))}
            </ul>
            <h6>Total Price: ${totalPrice}</h6>

            <hr />

            <h6>Payment Method</h6>
            <div className="form-check">
              <input
                className="form-check-input"
                type="radio"
                name="paymentMethod"
                id="cashOnDelivery"
                value="cash"
                checked={paymentMethod === "cash"}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              <label className="form-check-label" htmlFor="cashOnDelivery">
                Cash on Delivery
              </label>
            </div>
            <div className="form-check">
              <input
                className="form-check-input"
                type="radio"
                name="paymentMethod"
                id="creditCard"
                disabled
              />
              <label className="form-check-label text-muted" htmlFor="creditCard">
                Credit Card (coming soon)
              </label>
            </div>
            <div className="form-check">
              <input
                className="form-check-input"
                type="radio"
                name="paymentMethod"
                id="paypal"
                disabled
              />
              <label className="form-check-label text-muted" htmlFor="paypal">
                PayPal (coming soon)
              </label>
            </div>

            <hr />

            <h6>Confirm Address</h6>

            <div className="mb-3">
              {/* Map Section */}
              <h6>Select Delivery Location on Map:</h6>
              <div style={{ height: "300px" }}>
                <MapContainer
                  center={location}
                  zoom={13}
                  style={{ height: "100%", width: "100%" }}
                  whenCreated={(map) => map.invalidateSize()}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />
                  <LocationMarker
                    position={location}
                    onPick={(lat, lng) => {
                      setLocation([lat, lng]);
                      fetchAddress(lat, lng);
                    }}
                  />
                </MapContainer>
              </div>

              {/* Show selected address from map or manual input */}
              {lookingUp && <p className="mt-3 text-muted">Looking up address…</p>}
              {!lookingUp && selectedAddress && (
                <div className="mt-3 mb-3">
                  <h6>Selected Address (from map):</h6>
                  <p>{selectedAddress}</p>
                </div>
              )}
              <p className="small text-muted">
                Address search ©{" "}
                <a href="https://nominatim.org/" target="_blank" rel="noopener noreferrer">
                  Nominatim
                </a>{" "}
                / OpenStreetMap contributors
              </p>

              <hr />

              {/* Manual Address Input */}
              <h6>Or Enter Address Manually:</h6>
              <input
                type="text"
                className="form-control"
                placeholder="Enter your shipping address"
                value={manualAddress}
                onChange={(e) => setManualAddress(e.target.value)}
              />
            </div>

            <hr />

            {/* Contact and Email */}
            <h6>Contact Information</h6>
            <div className="mb-3">
              <label htmlFor="contact" className="form-label">
                Contact Number
              </label>
              <input
                type="tel"
                className="form-control"
                id="contact"
                placeholder="Enter your phone number"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </div>
            <div className="mb-3">
              <label htmlFor="email" className="form-label">
                Email Address
              </label>
              <input
                type="email"
                className="form-control"
                id="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {/* Alert Message */}
            {showAlert && (
              <div className={`alert alert-${alertType}`} role="alert">
                {alertMessage}
              </div>
            )}

            {/* Loading Spinner */}
            {loading && (
              <div className="d-flex justify-content-center mt-3">
                <Spinner animation="border" role="status">
                  <span className="visually-hidden">Loading...</span>
                </Spinner>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-danger" onClick={handleClose}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-success"
              onClick={handleConfirmAndPay}
              disabled={loading}
            >
              {loading ? "Placing order..." : "Place Order"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
