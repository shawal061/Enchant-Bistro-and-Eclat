const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const config = require("./config");
const { createLimiters } = require("./middleware/rateLimit");

// Builds the Express app without connecting to the database or listening,
// so tests can create their own.
function createApp({ rateLimits } = {}) {
  const app = express();
  app.set("trust proxy", config.trustProxy);

  const { authLimiter, apiLimiter } = createLimiters(rateLimits);

  app.use(
    helmet({
      // OpenStreetMap's tile and Nominatim servers require a Referer header;
      // helmet's default (no-referrer) gets the map blocked.
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      contentSecurityPolicy: {
        directives: {
          // Menu photos, map tiles and fonts come from other sites over HTTPS
          "img-src": ["'self'", "data:", "https:"],
          "font-src": ["'self'", "data:", "https:"],
          "style-src": ["'self'", "'unsafe-inline'", "https:"],
          // Address lookup on the checkout map
          "connect-src": ["'self'", "https://nominatim.openstreetmap.org"],
        },
      },
    }),
  );
  app.use(
    cors({
      origin: config.clientOrigins,
      credentials: true, // allow the session cookie
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      allowedHeaders: ["Content-Type"],
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api", apiLimiter);
  app.use(["/api/loginuser", "/api/createuser"], authLimiter);

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", commit: config.commit });
  });

  app.use("/api", require("./routes/auth"));
  app.use("/api", require("./routes/DisplayData"));
  app.use("/api", require("./routes/OrderAPI"));
  app.use("/api/admin", require("./routes/admin"));

  // In production the API also serves the built React app, so both share
  // one origin (no CORS or cross-site cookies needed).
  const indexHtml = path.join(config.frontendDist, "index.html");
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(config.frontendDist, { index: false, maxAge: "1h" }));
    // Client-side routes (/cart, /admin, ...) all load index.html
    app.get(/^\/(?!api\/).*/, (req, res) => {
      res.sendFile(indexHtml);
    });
  }

  // Unknown routes
  app.use((req, res) => {
    res.status(404).json({ success: false, message: "Not found" });
  });

  // Anything thrown and not handled in a route
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res
      .status(err.status || 500)
      .json({ success: false, message: err.expose ? err.message : "Server Error" });
  });

  return app;
}

module.exports = { createApp };
