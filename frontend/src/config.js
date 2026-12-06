// Base URL of the backend API. In development Vite proxies /api to the
// backend (see vite.config.js), and in production the backend serves the
// front end, so the default "/api" works for both. Set VITE_API_URL only
// when the API lives on a different origin.
export const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";
