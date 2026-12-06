# Changes: December 2026 cleanup

Fixes and restructuring after a full review of the project. The work is split into four
stacked pull requests (#1 → #4, all merged), followed by #5, which moves everything out of `my_app/`.
File paths in the tables below are written for the new layout (`backend/…` at the repo root, front-end files under `frontend/`).

## ⚠️ Do this yourself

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

## Not changed (suggestions)

- Payment is still simulated with a 5-second timer.
- Create React App is unmaintained; consider moving to Vite.
- `npm audit` reports advisories in some dependencies; review and upgrade separately.
- Login tokens are kept in `localStorage`; an httpOnly cookie would be safer against XSS.
