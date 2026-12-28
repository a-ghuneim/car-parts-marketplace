# Contributor instructions

Keep this codebase approachable for a developer learning TypeScript, React, or Express. Follow the existing marketplace conventions and use the nearest comparable feature as your example.

## Backend

The Express backend separates routes, validation, controllers, and services. Use this request flow for new and existing endpoints.

1. Register the router in `backend/src/app.ts`. In `backend/src/routes`, use `*.routes.ts` files to declare the HTTP method, URL, middleware, and controller. Keep authentication and role checks in the existing middleware chain.
2. Define input rules in `backend/src/validators/*.validator.ts` using Zod. Use the existing validation middleware for bodies, route parameters, and query strings. It passes parsed values to controllers through `res.locals.body`, `res.locals.params`, and `res.locals.query`.
3. In `backend/src/controllers/*.controller.ts`, read the request, call the service, and send the response. Pass the service the values it needs.
4. In `backend/src/services/*.service.ts`, write the business rules, Knex queries, and transactions. Reuse the pagination service, `AppError`, and centralized error middleware where they fit.

For an example in this repository, follow `GET /api/seller/products` from the [router mount](backend/src/app.ts) to the [seller products route](backend/src/routes/seller-products.routes.ts). The route checks seller approval and validates filters with the [product schema](backend/src/validators/products.validator.ts). The [controller](backend/src/controllers/products.controller.ts) passes those filters to the [service](backend/src/services/products.service.ts), which queries and paginates the seller's listings.

Use `backend/src/types` for shared types, `backend/src/config` for configuration, and `backend/src/database` for migrations and demo seeds. Backend relative TypeScript imports use `.js` extensions for Node's ES module runtime. Preserve existing endpoint URLs, response formats, validation, and database behavior unless the task calls for a change. See the [backend guide](backend/README.md) and [API contract](docs/API.md).

## Frontend

- Use `frontend/src/App.tsx` to find or register a page. Put page-specific code in `frontend/src/pages`, shared layout in `frontend/src/layouts`, and reusable controls in `frontend/src/components/ui`.
- Reuse `frontend/src/lib/api.ts` for requests and `useAsync` for loading data. Keep loading, empty, error, and success states easy to identify in the component.
- Use the existing contexts for shared state such as sessions and carts. Keep form or page state local when only one screen needs it.
- For changes to the standalone HTML template, edit its React source under `html template/source/src`. The live marketplace uses `frontend/src`. See the [frontend guide](frontend/README.md) and [template guide](<html template/README.md>).

## Coding style

- Use names that describe what values and functions do, such as `isSubmitting`, `selectedCategoryId`, and `handleSubmit`.
- Write one operation per line and make validation, error handling, and other branches easy to scan. Prefer an ordinary `if` block when a nested ternary would hide the decision.
- Keep related code together. Extract a helper when its name makes the caller easier to read or when it replaces meaningful duplication. Reuse established components, types, and libraries.
- Use TypeScript types at boundaries, especially request data and shared state. Reuse types inferred from Zod schemas where available.
- Comment on why a surprising step is needed, such as a database lock, a compatibility rule, or browser cleanup. Let clear names and code explain routine steps.
- Match the formatting of surrounding code. Keep changes focused on the task and preserve behavior that existing callers depend on.

## Verification

- Run `npm run build` in `frontend` for frontend changes or in `html template/source` for template changes.
- Run `npm test` in `backend` for backend changes. The database integrity test requires a local PostgreSQL connection and `RUN_DB_TESTS=1`. Report if it was skipped.
- For changes spanning the UI and API, exercise the affected workflow in the browser or through the API. Check relevant failure paths as well as the successful one.
- If the API reports `ECONNREFUSED 127.0.0.1:15432`, check that the local database is running. When using the project's Docker setup, run `docker compose up -d db` from `backend`. Use `http://localhost:3001/api/health/ready` to check the database connection.
