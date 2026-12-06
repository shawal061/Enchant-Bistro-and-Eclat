# Enchanté Bistro & Eclat

A restaurant food-ordering web app built with MongoDB, Express, React and Node.

- Browse the menu by category, search, pick a size and quantity
- Sign up / log in (bcrypt-hashed passwords, httpOnly cookie sessions)
- Cart and checkout with a delivery location picked on a map (Leaflet + OpenStreetMap), cash on delivery
- Order history with live order status and one-click reorder
- Admin page to edit the menu and move orders through placed → preparing → out for delivery → delivered

> **Owner checklist:** things only you can do (database, hosting, secrets) are in [TODO-OWNER.md](TODO-OWNER.md).
> Everything that changed and why is in [CHANGES.md](CHANGES.md).

## Project structure

```
frontend/               React app (Vite)
├── index.html
├── public/             icons, manifest, logo, photos, placeholder dish image
└── src/
    ├── styles/         Sass: design tokens, Bootstrap theme, per-area styles
    ├── components/     header, footer, layout, toasts, cart and auth contexts
    │   ├── menu/       dish row, dish dialog, category chips, cart bar
    │   └── checkout/   delivery map (lazy-loaded)
    ├── screens/        Home, Cart, Checkout, Orders, Login, Signup, Admin, NotFound
    ├── format.js       price formatting (VITE_CURRENCY)
    ├── api.js          fetch wrapper (sends the session cookie)
    └── config.js       API base URL (VITE_API_URL, default /api)

backend/                Express API (also serves frontend/dist in production)
├── index.js            connects to MongoDB and starts the server
├── app.js              Express app: security headers, rate limits, routes
├── config.js           settings from environment variables
├── middleware/         auth (session cookie), admin check, rate limits
├── models/             User, Order, FoodItem, FoodCategory
├── routes/             auth, menu, orders, admin
├── utils/pricing.js    server-side order pricing
├── data/               menu seed data
├── scripts/            seed.js, make-admin.js
└── test/               API tests (in-memory MongoDB)

docs/                   development notes
render.yaml             Render hosting blueprint
.github/workflows/      CI (pull requests) and Deploy (main)
```

## Running locally

Requires **Node.js 22.12+** and a MongoDB database (for example a free MongoDB Atlas cluster).

**1. Backend**

```bash
cd backend
cp .env.example .env      # fill in MONGO_URI and JWT_SECRET
npm install
npm run seed              # load the menu (replaces the menu collections only)
npm run dev               # API on http://localhost:5000, restarts on changes
```

Make yourself an admin after signing up in the app:

```bash
npm run make-admin -- you@example.com
```

**2. Front end** (second terminal)

```bash
cd frontend
npm install
npm run dev               # http://localhost:3000, /api is proxied to the backend
```

**Production-style run** (one server, one origin):

```bash
cd frontend && npm run build
cd ../backend && npm start   # serves the app and API on http://localhost:5000
```

## Checks

Run in `backend/` and in `frontend/`:

```bash
npm test                  # backend: API tests with in-memory MongoDB; frontend: cart tests
npm run lint
npm run format            # or format:check
```

The frontend also has `npm run build`. GitHub Actions runs all of these on every pull request.

## Deployment

Pushes to `main` run the **Deploy** workflow: CI → Render deploy hook → wait until the new
version is live → delete merged branches (everything except `main`, branches with open pull
requests, and branches with commits added after their merge). Setup steps are in
[TODO-OWNER.md](TODO-OWNER.md).

## Notes

- Secrets live only in `backend/.env` (gitignored) and in Render's dashboard.
- Card and PayPal payments are not implemented yet; checkout is cash on delivery.
