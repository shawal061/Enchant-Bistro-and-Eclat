# Enchanté Bistro & Eclat

A restaurant food-ordering web app built with the MERN stack (MongoDB, Express, React, Node).

- Browse the menu by category, search, pick a size and quantity
- Sign up / log in (bcrypt-hashed passwords, JWT sessions)
- Cart, checkout with a delivery location picked on a map (Leaflet + OpenStreetMap)
- Order history and one-click reorder

## Project structure

```
frontend/               React app (Create React App)
├── public/             static files: logo, carousel images
└── src/
    ├── components/     reusable pieces: Navbar, Footer, Cards, cart context
    ├── screens/        pages: Home, Login, Signup, Cart, CheckOut, OrderHistory
    ├── css/
    └── config.js       API base URL (REACT_APP_API_URL)

backend/                Express API
├── index.js            server setup, CORS, error handling
├── config.js           reads settings from environment variables
├── db.js               MongoDB connection
├── middleware/         auth (verifies the login token)
├── models/             User, Order
├── routes/             /api/createuser, /loginuser, /foodData, /save-order, /order-history, /reorder
├── utils/              server-side order pricing
├── data/               menu seed data (foodItems.json, foodCategories.json)
└── scripts/            seed.js

docs/                   development notes

The front end and back end are separate npm projects, each with its own
package.json, node_modules and .env.
```

## Running locally

Requires Node.js 18+ and a MongoDB database (for example a free MongoDB Atlas cluster).

**1. Backend**

```bash
cd backend
cp .env.example .env      # then fill in MONGO_URI and JWT_SECRET
npm install
npm run seed              # loads the menu into the database (replaces menu collections only)
npm run dev               # API on http://localhost:5000 (npm start for no auto-reload)
```

**2. Front end** (in a second terminal)

```bash
cd frontend
npm install
npm start                 # http://localhost:3000
```

The front end talks to `http://localhost:5000/api` by default. To use another API URL, copy
`frontend/.env.example` to `frontend/.env` and set `REACT_APP_API_URL`.

## Tests

```bash
cd frontend
npm test                  # cart reducer tests
```

## Notes

- Secrets live only in `backend/.env`, which is gitignored. Never commit it.
- Payment is simulated; no real payment provider is integrated.
- See [CHANGES.md](CHANGES.md) for the December 2026 cleanup.
