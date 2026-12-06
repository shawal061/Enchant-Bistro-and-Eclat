// Central place for configuration. Values come from environment variables
// (loaded from backend/.env in development). Never hard-code secrets here.
require("dotenv").config({ path: require("path").join(__dirname, ".env") });

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}. See backend/.env.example.`);
  }
  return value;
}

const isProduction = process.env.NODE_ENV === "production";

module.exports = {
  isProduction,
  mongoURI: required("MONGO_URI"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  port: Number(process.env.PORT) || 5000,
  // Comma-separated list of front-end URLs allowed to call the API
  clientOrigins: (process.env.CLIENT_ORIGIN || "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  // Send the session cookie only over HTTPS (on by default in production)
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : isProduction,
  // Number of reverse proxies in front of the app (1 on Render/Heroku), so
  // rate limiting sees the real client IP. 0 when running locally.
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  // Built front end to serve from the same origin (npm run build in frontend/).
  // Served only if the folder exists.
  frontendDist: require("path").resolve(__dirname, process.env.FRONTEND_DIST || "../frontend/dist"),
  // Commit being run (set automatically by Render); shown on /api/health
  commit: process.env.RENDER_GIT_COMMIT || process.env.GIT_COMMIT || "",
};
