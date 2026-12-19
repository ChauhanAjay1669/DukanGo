# DukaanGo — Har Dukaan, Ab Online!

Hyperlocal multi-vendor marketplace connecting Indian customers with independent local shops. Compare product prices across nearby shops and order from the shop of your choice.

## Repository Structure

```text
DukaanGo/
  apps/
    customer-mobile/    # React Native + Expo customer app
    delivery-mobile/    # React Native + Expo delivery partner app
    customer-web/       # React + Vite + Tailwind customer web app
    vendor-web/         # React + Vite + Tailwind shopkeeper dashboard
    admin-web/          # React + Vite + Tailwind admin dashboard
  server/               # Node.js + Express + MongoDB modular monolith API
  packages/
    shared-constants/   # Shared roles, statuses, units, and constants
    api-client/         # Shared API helpers
  docs/                 # Architecture, API, Database, and Status docs
```

## Windows CMD Setup

1. Copy environment template:
```cmd
copy .env.example .env
```

2. Install dependencies across workspaces:
```cmd
npm install
```

3. Ensure MongoDB is running locally or set `MONGODB_URI` in `.env` to your MongoDB Atlas URI.

4. Start the backend API in development mode:
```cmd
npm run dev:server
```

5. Run backend tests:
```cmd
npm run test:server
```

6. Verify health endpoint:
```cmd
curl http://localhost:5000/api/v1/health
```
