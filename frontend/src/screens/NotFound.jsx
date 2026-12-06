import { Link } from "react-router-dom";
import { MapPinOff } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container">
      <div className="empty-state">
        <MapPinOff size={44} aria-hidden />
        <h1 className="h2">This page doesn’t exist</h1>
        <p className="text-muted-ink">
          The link may be old or mistyped. The menu is a good place to start.
        </p>
        <Link to="/" className="btn btn-primary btn-lg">
          Go to the menu
        </Link>
      </div>
    </div>
  );
}
