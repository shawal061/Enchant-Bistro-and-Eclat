import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Leaflet's default marker images, bundled from the installed package
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Nominatim (OpenStreetMap's free geocoder) allows at most 1 request per
// second, so lookups wait until the user stops clicking for a moment.
const GEOCODE_DELAY_MS = 1000;
const DEFAULT_CENTER = [22.366393, 91.822945]; // Chattogram, 2 No. Gate

function ClickToPick({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// Map for choosing the delivery spot. Calls onAddress(text) with the
// street address of the clicked point.
export default function DeliveryMap({ onAddress }) {
  const [position, setPosition] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | looking | done | failed
  const timer = useRef(null);
  const request = useRef(null);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      request.current?.abort();
    },
    [],
  );

  const pick = (lat, lng) => {
    setPosition([lat, lng]);
    clearTimeout(timer.current);
    request.current?.abort();
    setStatus("looking");
    timer.current = setTimeout(async () => {
      const controller = new AbortController();
      request.current = controller;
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
        if (!data.display_name) throw new Error("No address");
        onAddress(data.display_name);
        setStatus("done");
      } catch (error) {
        if (error.name !== "AbortError") setStatus("failed");
      }
    }, GEOCODE_DELAY_MS);
  };

  return (
    <div className="delivery-map">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={13}
        scrollWheelZoom={false}
        className="delivery-map-canvas"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <ClickToPick onPick={pick} />
        {position && <Marker position={position} />}
      </MapContainer>
      <p className="delivery-map-hint" aria-live="polite">
        {status === "idle" && "Tap the map where we should deliver, or type the address below."}
        {status === "looking" && "Finding the address…"}
        {status === "done" && "Address filled in below. Add a flat or house number if needed."}
        {status === "failed" && "Couldn't find an address there. Type it below instead."}
        <span className="delivery-map-credit">
          Address search by{" "}
          <a href="https://nominatim.org/" target="_blank" rel="noopener noreferrer">
            Nominatim
          </a>
        </span>
      </p>
    </div>
  );
}
