# Local marketplace demo

From the backend directory, configure the PostgreSQL connection in `.env` for a local development instance. Set `POSTGRES_DB` to a dedicated database such as `marketplace_demo` and create that database before running the commands below. The application and Knex use the same connection settings.

```sh
npm run migrate
npm run seed
npm run dev
```

**Reseeding a database whose name ends in `_demo` replaces all marketplace accounts, catalog records and orders in one transaction.** Other database names are accepted only when the marketplace tables are empty. Production mode rejects the seed.

## Demo sign-in

Use the application's login screen with an email below and the shared password `GarageDemo-Local42!`. For direct API calls, send `X-CSRF-Protection: 1` to `POST /api/auth/login` and keep the returned session cookie. These public credentials are for disposable local databases. The fixture stores a precomputed Argon2id hash compatible with the application's normal login flow.

| Role | Email |
| --- | --- |
| Administrator | `admin@marketplace.test` |
| Approved sellers | `seller1@marketplace.test` through `seller3@marketplace.test` |
| Customers | `customer1@marketplace.test` through `customer5@marketplace.test` |

The demo has eight categories, three makes and models, 21 compatible listings and five customer orders. New listings start with 24 units and used listings with four. Stored stock reflects the units in the seeded orders. Each demo listing has a generated illustration of its part. Run `npm run migrate` to add the images to an existing demo catalog without reseeding.

## Seed only the local administrator

After running the migrations, run this command from `backend` to add `admin.local@marketplace.test` alongside existing data.

```sh
npm run seed -- --specific 02_local_admin.ts
```

Sign in with the password in your local Postman login JSON. The seed stores its Argon2id hash. Rerunning it preserves an existing active administrator's password. The seed requires a local database outside production.
