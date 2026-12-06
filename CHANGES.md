# Changes

Two rounds of work, both December 2026. Things only the owner can do are in
[TODO-OWNER.md](TODO-OWNER.md).

- [Round 2: security, admin, tooling, deployment (#6–#10)](#round-2-security-admin-tooling-deployment-6-10)
- [Round 1: cleanup (#1–#5)](#round-1-cleanup-1-5)

# Round 1: cleanup (#1–#5)

Fixes and restructuring after a full review of the project. The work is split into four
stacked pull requests (#1 → #4, all merged), followed by #5, which moves everything out of `my_app/`.
File paths in the tables below are written for the new layout (`backend/…` at the repo root, front-end files under `frontend/`).

## ⚠️ Do this yourself (now tracked in TODO-OWNER.md)

1. **Change the MongoDB Atlas password** (or delete that database user). The old connection
   string and password were committed to this public repo and are still in git history.
   Removing them from the code doesn't remove them from history. (When this was written,
   the cluster's hostname no longer resolved, so the cluster may already be deleted. If so,
   create a new one.)
2. Create `backend/.env` from `backend/.env.example` with the new connection
   string and a new random `JWT_SECRET`, then run `npm run seed` to load the menu.
3. Optional: purge the old secrets from git history (e.g. `git filter-repo`) and force-push.
   This wasn't done automatically because it rewrites published history.

## PR #1: Security: secrets and order authentication

| Change | Files |
|---|---|
| MongoDB URI and JWT secret moved from source code to environment variables (`dotenv`); server refuses to start without them | `backend/config.js`, `backend/db.js`, `backend/routes/CreateUser.js`, `backend/routes/OrderAPI.js`, `backend/.env.example`, `.gitignore` |
| Leaked credentials removed from notes | `docs/notes.txt` |
| Login tokens expire (`JWT_EXPIRES_IN`, default 7 days) | `backend/routes/CreateUser.js` |
| Auth middleware: verifies `authToken`, returns 401 for missing/invalid/expired tokens (order history used to return 500) | `backend/middleware/auth.js` |
| `/save-order` now requires login. It used to accept any `userId` and price from anyone | `backend/routes/OrderAPI.js` |
| Prices and totals are computed on the server from the menu; size and quantity are validated | `backend/utils/pricing.js` |
| `/save-order` and `/reorder` share one handler; user comes from the token; address required | `backend/routes/OrderAPI.js` |
| Orders store unit price and `foodId` | `backend/models/Order.js` |
| Checkout sends the token, only clears the cart after the order is saved, redirects to login on 401 | `frontend/src/screens/CheckOut.js` |
| Reorder sends only items and address | `frontend/src/screens/OrderHistory.js` |

## PR #2: Backend restructure

| Change | Files |
|---|---|
| `db.js` only connects. It no longer loads the menu and **all user records** into globals at startup | `backend/db.js` |
| Menu is read from the database on every request, so changes appear without a restart; `GET /foodData` added | `backend/routes/DisplayData.js` |
| One CORS setup driven by `CLIENT_ORIGIN` (there were two conflicting ones) | `backend/index.js`, `backend/config.js` |
| JSON body parsing before all routes, `/api/health`, JSON 404 and error handlers | `backend/index.js` |
| Server waits for the database and exits with a clear error if it can't connect | `backend/index.js` |
| Signup uses try/catch (an unhandled promise rejection before); unique email index; duplicate-key race handled; `location` validated | `backend/routes/CreateUser.js`, `backend/models/User.js` |
| Login returns HTTP 500 on server errors instead of 200 | `backend/routes/CreateUser.js` |
| `npm start`, `npm run dev`, `npm run seed`; nodemon moved to devDependencies | `backend/package.json` |
| Menu data moved to `backend/data/`; seed script replaces the manual `mongoimport` process | `backend/data/foodItems.json` (was `foodData2.json`), `backend/data/foodCategories.json` (was `foodCategory.json`), `backend/scripts/seed.js` |

## PR #3: Front end

| Change | Files |
|---|---|
| API URL configurable via `REACT_APP_API_URL` instead of hard-coded `localhost:5000` in five screens | `frontend/src/config.js`, `frontend/.env.example`, all screens |
| **Cart total bug:** price × qty was multiplied by qty again (2 × $130 showed $520), and prices went stale when quantity changed. Cart now stores the unit price | `frontend/src/components/Cards.js`, `frontend/src/screens/Cart.js`, `frontend/src/screens/CheckOut.js` |
| Unique list keys for the same item in different sizes; size shown at checkout | `frontend/src/screens/Cart.js`, `frontend/src/screens/CheckOut.js` |
| Auth token no longer printed to the browser console; menu/cart debug logs removed | `frontend/src/screens/Login.js`, `frontend/src/screens/Home.js`, `frontend/src/components/Cards.js` |
| Menu fetched with GET and HTTP errors reported | `frontend/src/screens/Home.js` |
| Empty footer social links fixed (lint errors) | `frontend/src/components/Footer.js` |
| Empty `Testing.js` and broken default `App.test.js` removed; cart reducer tests added | `frontend/src/components/ContextReducer.test.js` |

## PR #4: Repository hygiene and docs

| Change | Files |
|---|---|
| `.gitattributes` enforces LF line endings, so Windows checkouts stop showing every file as modified | `.gitattributes` |
| Notes and screenshot moved to a `docs/` folder | `docs/notes.txt`, `docs/mongo_problem_solution.png` |
| Stale UTF-16 directory dumps removed | `tree.txt`, `my_app/tree.txt` (old layout) |
| Project README with structure and setup; CRA boilerplate README removed | `README.md`, `my_app/README.md` (old layout) |
| This file | `CHANGES.md` |

## PR #5: Separate front end and back end at the repo root

| Change | Files |
|---|---|
| The `my_app/` wrapper folder is gone. The React app moved to `frontend/`; `backend/` and `docs/` moved to the root | everything (renames only, history preserved) |
| One root `.gitignore` covering both projects | `.gitignore` (was `my_app/.gitignore`) |
| Package names `my_app` / `backend` renamed to `enchante-bistro-frontend` / `enchante-bistro-backend` | `frontend/package.json`, `backend/package.json` and their lockfiles |
| README, `.env.example` and notes updated for the new paths | `README.md`, `frontend/.env.example`, `docs/notes.txt` |

## Behaviour changes to know about

- Everyone has to log in again (new JWT secret, tokens now expire).
- Reorders are charged at **current** menu prices.
- Orders saved before this change store the line total as `price`; new orders store the unit price.
- If the `users` collection already has duplicate emails, MongoDB can't build the new unique index until they're removed (logged, not fatal).

## Verification

- Pricing and auth checks: forged or old-secret tokens get 401; bad sizes, quantities and unknown items are rejected.
- End-to-end against an in-memory MongoDB: seed, signup, duplicate signup, login, menu, an order with a forged
  `userId` and `totalPrice: 1` (saved for the real user at the correct price), history, reorder, 404.
- `CI=true react-scripts build` compiles with no warnings; `react-scripts test`: 5/5 passing.

## Not changed in round 1 (suggestions)

All of these were addressed in round 2 below, except real online payments (see TODO-OWNER.md).

- Payment is still simulated with a 5-second timer.
- Create React App is unmaintained; consider moving to Vite.
- `npm audit` reports advisories in some dependencies; review and upgrade separately.
- Login tokens are kept in `localStorage`; an httpOnly cookie would be safer against XSS.

# Round 2: security, admin, tooling, deployment (#6–#10)

Five stacked pull requests. **Merge in order: #6 → #7 → #8 → #9 → #10.** Paths are from the repo root.

## PR #6: Security hardening

| Change | Files |
|---|---|
| helmet, express-rate-limit, cookie-parser added; `npm audit fix`; nodemon replaced by `node --watch` (its dependency carried the remaining advisories). Backend audit: 0 vulnerabilities | `backend/package.json`, `backend/package-lock.json` |
| Security headers; JSON bodies capped at 100 kB | `backend/index.js` (later `backend/app.js`) |
| Rate limits: 10 login/signup attempts and 300 API requests per 15 minutes per IP; `TRUST_PROXY` setting | `backend/middleware/rateLimit.js`, `backend/config.js` |
| Signup passwords need 8+ characters with a letter and a number; validation messages returned to the user | `backend/routes/auth.js` |
| Emails trimmed and lowercased; case-insensitive login so older accounts still work | `backend/routes/auth.js`, `backend/models/User.js` |
| **Sessions moved from a token in localStorage to an httpOnly, SameSite=Lax cookie** (Secure in production) | `backend/routes/auth.js`, `backend/middleware/auth.js` |
| New `GET /api/me` and `POST /api/logout`; signup logs you in; same error for unknown email and wrong password | `backend/routes/auth.js` (was `CreateUser.js`) |
| Front end: one `api()` helper and an `AuthContext`; all screens use them; axios and jwt-decode removed | `frontend/src/api.js`, `frontend/src/components/AuthContext.jsx`, screens |
| Real error messages on login/signup; password rules shown; checkout alert colour fixed | `frontend/src/screens/Login.jsx`, `Signup.jsx`, `CheckOut.jsx` |

## PR #7: Orders and admin

| Change | Files |
|---|---|
| Orders store phone, email, payment method (cash) and status (placed / preparing / out for delivery / delivered / cancelled) | `backend/models/Order.js` |
| `save-order` validates address, phone, email, payment method | `backend/routes/OrderAPI.js` |
| `reorder` takes an order id; the server re-prices the user's own order and copies its delivery details | `backend/routes/OrderAPI.js` |
| `FoodItem` and `FoodCategory` models with price validation; fixed the order→user populate reference | `backend/models/*`, `backend/utils/pricing.js`, `backend/routes/DisplayData.js` |
| Admin role checked against the database; admin API for menu CRUD and order status | `backend/models/User.js`, `backend/middleware/admin.js`, `backend/routes/admin.js` |
| `npm run make-admin -- email [--remove]` | `backend/scripts/make-admin.js` |
| Checkout sends real contact details; fake 5-second payment removed; Card/PayPal marked "coming soon" | `frontend/src/screens/CheckOut.jsx` |
| Order history shows status and payment; no artificial 3-second reorder wait | `frontend/src/screens/OrderHistory.jsx`, `frontend/src/orderStatus.js` |
| New `/admin` page: orders (filter, change status) and menu editor (sizes and prices) | `frontend/src/screens/Admin.jsx`, `App.jsx`, `Navbar.jsx` |

## PR #8: Vite, tests, linting, CI

| Change | Files |
|---|---|
| Create React App → **Vite 8**; Jest → Vitest; build output `dist/`; dev server proxies `/api` | `frontend/package.json`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/src/main.jsx` |
| `REACT_APP_API_URL` → `VITE_API_URL` (default `/api`) | `frontend/src/config.js`, `frontend/.env.example` |
| Duplicate CDN copies of Bootstrap, jQuery, Popper and Leaflet CSS removed from the page | `frontend/index.html` |
| JSX files renamed `.jsx`; CRA leftovers (web-vitals, Testing Library, setupTests, bootstrap-dark-5) removed | `frontend/src/**` |
| react-router-dom 6 → 7 (security advisory). Front-end audit: 0 vulnerabilities | `frontend/package.json` |
| Admin page and checkout map lazy-loaded: main bundle 496 kB → 332 kB | `frontend/src/App.jsx`, `frontend/src/screens/Cart.jsx` |
| ESLint 9 in both projects; fixes for what it found (unused imports, switch-case declaration, map marker recreated each render) | `*/eslint.config.js`, `frontend/src/**` |
| App split from startup so tests can build it; 24 API tests (node:test + supertest + in-memory MongoDB) | `backend/app.js`, `backend/index.js`, `backend/test/*` |
| Prettier for both projects; whole codebase formatted in one commit | `.prettierrc.json`, `.prettierignore` |
| GitHub Actions CI: lint, format check, tests, build on every pull request | `.github/workflows/ci.yml` |

## PR #9: Front-end polish

| Change | Files |
|---|---|
| Map marker icons bundled from the installed Leaflet instead of a CDN copy of v1.7.1 | `frontend/src/screens/CheckOut.jsx` |
| Address lookups follow Nominatim's policy: one request after clicks settle, stale ones cancelled, attribution shown | `frontend/src/screens/CheckOut.jsx` |
| Home page: loading spinner, error with "Try again", "No dishes match" for searches | `frontend/src/screens/Home.jsx` |
| Navbar menu button for screens under 992px (links were unreachable on phones/tablets) | `frontend/src/components/Navbar.jsx` |
| Broken menu photos fall back to a placeholder | `frontend/src/components/Cards.jsx`, `frontend/public/placeholder-dish.svg` |

## PR #10: Deployment and branch cleanup

| Change | Files |
|---|---|
| `/api/me` answers `user: null` when logged out (no console error on every page) | `backend/routes/auth.js` |
| The API serves the built front end (same origin, no CORS needed); client routes fall back to `index.html` | `backend/app.js`, `backend/config.js` |
| Content Security Policy tuned for the app; Referrer-Policy fixed so OpenStreetMap stops blocking map tiles; current OSM tile URL | `backend/app.js`, `frontend/src/screens/CheckOut.jsx` |
| `/api/health` reports the running commit | `backend/app.js` |
| Render blueprint (one free web service) | `render.yaml` |
| **Deploy workflow:** on push to `main`, CI → Render deploy → wait until live → **delete merged branches except `main`** (keeps branches with open PRs or new commits) | `.github/workflows/deploy.yml`, `.github/workflows/ci.yml` |
| Repository setting **"Automatically delete head branches"** turned on, so merged PR branches go away immediately too | GitHub repo settings |
| README rewritten; owner checklist; this file | `README.md`, `TODO-OWNER.md`, `CHANGES.md`, `backend/.env.example` |

## Behaviour changes in round 2

- Everyone has to log in again (session moved to a cookie).
- Signup needs a stronger password; existing accounts keep their passwords.
- Checkout requires phone and email, and only cash on delivery is accepted.
- Front-end commands: `npm run dev` (or `npm start`) and `npm run build`, which outputs to `frontend/dist`.
- Node.js 22.12+ is needed for the front end.

## Verification in round 2

- Backend: 28 API tests pass (auth, cookies, rate limits, pricing, orders, ownership, admin, static serving, headers).
- Front end: lint clean, 5 tests pass, production build succeeds; `npm audit` reports 0 vulnerabilities in both projects.
- Full browser test of the production setup (built app served by the API, in-memory MongoDB): signup,
  menu, cart total, checkout with map and address lookup, order history, admin status change and
  menu editing. That run found and fixed the navbar, map tile, placeholder and `/me` issues above.
- Branch cleanup dry-run against this repository selected exactly the five merged round-1 branches.

