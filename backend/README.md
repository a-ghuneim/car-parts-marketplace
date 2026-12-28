# Marketplace backend

The backend runs on Node.js 24 or later and stores marketplace data in PostgreSQL.

Follow the [local setup guide](../README.md#start-from-a-clean-clone) to configure the environment, start PostgreSQL, apply migrations, and load the sample data. See the [v2 ERD](../docs/ERD.md) for the schema and the [seed guide](src/database/seeds/README.md) for local sign-in accounts.

Login sets the HTTP-only `partline_session` cookie. Use a cookie jar and send `X-CSRF-Protection: 1` on write requests when testing the API from a command-line client. The Vite development proxy and the live frontend's API client handle this for browser requests. See the [authentication contract](../docs/API.md#2-authentication-and-authorization).

## Follow a request through the code

[`src/index.ts`](src/index.ts) starts the server, and [`src/app.ts`](src/app.ts) mounts each router. Follow `GET /api/seller/products` through these files to see how the backend handles a request.

1. The route declares the HTTP method, URL, and middleware. For `GET /api/seller/products`, the [seller products route](src/routes/seller-products.routes.ts) checks seller approval and validates the query using the [product validator](src/validators/products.validator.ts).
2. The [products controller](src/controllers/products.controller.ts) reads the validated filters, calls the service, and sends the JSON response.
3. The [products service](src/services/products.service.ts) queries PostgreSQL. The [pagination service](src/services/pagination.service.ts) adds the page totals.

Shared TypeScript types live in `src/types`, while database migrations and seed data live in `src/database`.

When a request fails, [`src/middleware/error.middleware.ts`](src/middleware/error.middleware.ts) turns the error into a JSON response the frontend can display. The [API guide](../docs/API.md) lists the routes and response formats.

Run `npm run build` to check the TypeScript code. Run `npm test` with `RUN_DB_TESTS=1` and a local PostgreSQL connection to include the [order fulfillment tests](test/order-fulfillment.db.test.mjs). They cover order visibility, status transitions, concurrent cancellation, and transaction rollback. Each run migrates and drops its own temporary schema. The database user needs permission to create schemas.
