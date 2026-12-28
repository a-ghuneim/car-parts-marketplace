# Migrations

Run `npm run migrate:make -- create_resource` to add a migration.

## Schema (approved 10-table ERD)

See the [PostgreSQL v2 ERD](../../../../docs/ERD.md) for columns, keys, and relationships.

Migrations run in filename order, which follows foreign-key dependencies:

| # | Migration | Depends on |
|---|---|---|
| 00 | `set_updated_at()` trigger function | — |
| 01 | `users` | — |
| 02 | `seller_profiles` | users |
| 03 | `categories` | — |
| 04 | `car_makes` | — |
| 05 | `car_models` | car_makes |
| 06 | `products` | seller_profiles, categories |
| 07 | `product_compatibilities` | products, car_models |
| 08 | `orders` | users |
| 09 | `seller_orders` | orders, seller_profiles |
| 10 | `order_items` | seller_orders, products |
| 11 | v2 constraints and seller/status index | existing marketplace tables |
| 12 | demo product image backfill | products, seller_profiles, users |

The schema has no `carts` / `cart_items` tables.

Migration 11 normalizes existing email addresses in the migration transaction. If addresses collide after normalization or existing rows violate a new constraint, PostgreSQL rolls back the migration. Resolve the conflicting records before retrying. Rolling back after recording a compatibility year above 2100 requires resolving those rows because the previous schema caps years at 2100.

To verify the schema, configure the backend for a local PostgreSQL database and run `npm test` with `RUN_DB_TESTS=1` from `backend`. The test migrates and removes its own temporary schema and requires permission to create schemas.

## Commands

```bash
npm run migrate            # apply all pending migrations
npm run migrate:status     # list applied / pending migrations
npm run migrate:rollback   # roll back the last batch
npm run migrate:rollback -- --all   # roll back everything
```

## Rules

- Never edit a migration that has already been applied on a shared database. Add a new corrective migration instead.
- Every migration must implement `down` so rollback works.
- Status/role style columns are `VARCHAR` with `CHECK` constraints (lowercase values, e.g. `new` / `used`).
