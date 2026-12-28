# PartLine car parts marketplace

PartLine connects customers with sellers of new and used car parts. This repository contains the React storefront and dashboards in [frontend](frontend/README.md), the Express API in [backend](backend/README.md), and the PostgreSQL migrations and demo data in [backend/src/database](backend/src/database).

## Prerequisites

- Git and Node.js 24 or later with npm.
- Docker with Compose v2 running. The included Compose file starts PostgreSQL 17. You can also use PostgreSQL 17 installed locally.

## Start from a clean clone

```sh
git clone https://github.com/a-ghuneim/car-parts-marketplace.git
cd car-parts-marketplace/backend
npm ci
```

Copy [backend/.env.example](backend/.env.example) to `backend/.env`. Set `POSTGRES_PASSWORD` to a password for your local database, `POSTGRES_DB` to `marketplace_demo`, and `JWT_SECRET` to a unique random value of at least 32 characters. Run the command below to generate a value locally and paste it into your `.env`.

```sh
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

From `backend`, start PostgreSQL, apply the Knex migrations, load the sample data, and start the API.

```sh
docker compose up -d --wait db
npm run migrate
npm run seed
npm run dev
```

With a local PostgreSQL install, create the role and an empty `marketplace_demo` database owned by that role. Match the database settings in `.env` to your instance and start at `npm run migrate`. A fresh Docker volume creates the configured role and database automatically. Compose stops the database with `docker compose stop db` and keeps the named volume for the next run.

**Use a disposable database for demo data.** Rerunning the seed on a database ending in `_demo` replaces its marketplace records. See the [seed guide](backend/src/database/seeds/README.md) for seed behavior and [migration guide](backend/src/database/migrations/README.md) for status and rollback commands.

Open a second terminal in `frontend`.

```sh
npm ci
npm run dev
```

Open [the storefront](http://localhost:5173) and [the API readiness check](http://localhost:3001/api/health/ready). The latter returns `{"status":"ready"}` when the API can reach PostgreSQL. Vite forwards `/api` and `/uploads` to port 3001. If readiness fails or the backend reports `ECONNREFUSED 127.0.0.1:15432`, check `docker compose ps` from `backend` and confirm the port in `.env`.

## Environment variables

Keep local settings in the ignored `backend/.env` and `frontend/.env.local` files. The tracked examples contain configuration defaults and blank fields for secrets.

| Backend variable | Local setup |
| --- | --- |
| `NODE_ENV`, `PORT` | `development` and `3001` |
| `DB_HOST`, `DB_PORT`, `DB_SSL` | `127.0.0.1`, `15432`, and `false` for Docker |
| `POSTGRES_USER`, `POSTGRES_DB`, `POSTGRES_PASSWORD` | Match the local PostgreSQL role, database, and password. Compose initializes a fresh volume with these settings. |
| `JWT_SECRET` | A locally generated session signing secret of at least 32 characters |
| `CORS_ALLOWED_ORIGINS` | Leave blank with the Vite proxy. Use a comma-separated list of exact origins for direct browser access. |
| `TRUSTED_PROXY_IPS` | Leave blank locally. Sets the trusted reverse proxy IPs. |
| `API_RATE_LIMIT`, `API_RATE_WINDOW_SECONDS` | Default to 120 requests per 60 seconds. |

The frontend works without an env file on the default ports. To configure it, copy [frontend/.env.example](frontend/.env.example) to `frontend/.env.local` and set `VITE_API_URL`. It defaults to `/api`. For example, if you move the API to port 3301, set it to `http://localhost:3301/api` and set `CORS_ALLOWED_ORIGINS=http://localhost:5173` in the backend. Use `localhost` for both browser URLs so the session cookie can be used across ports. Restart Vite after editing its env file. All `VITE_` settings are public in the browser bundle.

## Try the local demo

Use the [local demo logins](backend/src/database/seeds/README.md#demo-sign-in) to sign in as a customer, seller, or admin. The seed includes 21 listings, three approved sellers, and five sample orders.

1. Browse **Shop parts**, open an in-stock listing, and add it to the cart as a guest. Refresh and check that the item remains in the cart.
2. Choose **Proceed to checkout**, then **Log in to check out**. Sign in as `customer1@marketplace.test` and check that the guest item carries over. Use fictional delivery details to place a cash-on-delivery order, then open **My orders** to verify it.
3. Sign in as the seller who owns the listing and open the order from the seller dashboard. Sign in as the demo admin to see the full marketplace order under **Orders**.

## Build and verify

| Directory | Command | What it checks |
| --- | --- | --- |
| `backend` | `npm test` | Builds TypeScript and runs the Node test suite |
| `backend` | `npm run build` then `npm start` | Starts the compiled API after migrations are applied |
| `frontend` | `npm run build` | Type-checks and builds the React app |

Run backend tests with PostgreSQL enabled from `backend`. The database user needs permission to create schemas. The tests migrate and remove a temporary schema.

```sh
# Bash
RUN_DB_TESTS=1 npm test
```

```powershell
$env:RUN_DB_TESTS = '1'
npm test
Remove-Item Env:RUN_DB_TESTS
```

## Handover

- [Requirements and MVP scope](docs/REQUIREMENTS.md) covers the CPM-14 cart revision and acceptance criteria.
- [REST API contract](docs/API.md) lists routes, permissions, request bodies, and response formats.
- [PostgreSQL v2 ERD](docs/ERD.md) shows the ten application tables and their relationships.
- [Trainer demonstration](docs/TRAINER_DEMO.md) walks through approval, listing, checkout, and delivery tracking.

The cart persists in the current browser through React Context and `localStorage`. It has no cross-device sync or server storage. Checkout requires an authenticated customer and uses cash on delivery only. The UI blocks repeated submissions while a request is running, but the MVP has no durable checkout idempotency. If the result is uncertain, check order history before trying again.
