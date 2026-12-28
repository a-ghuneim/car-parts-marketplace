# Car Parts Marketplace — REST API Contract

**Version:** 1.0 (proposed for team review)  
**Jira:** [CPM-18 — Define REST API Contracts](https://ahmadmghuneim.atlassian.net/browse/CPM-18)  
**Team:** Ahmad Ghuneim, Bilal Yassin, Louay Abou Merhi  
**Database:** PostgreSQL, 10-table MVP schema (car_parts_marketplace_v2.sql)  
**Scope:** Two-week MVP; new and used car parts, multiple sellers, cash on delivery.

This document is the shared agreement between frontend and backend developers. Implement against it rather than inventing independent routes or response formats. Examples use fictional records.

## 1. General conventions

| Item | Convention |
|---|---|
| Base URL | `http://localhost:3001/api` for local development |
| Frontend configuration | `VITE_API_URL`, including `/api`. Defaults to `/api` |
| Request and response format | JSON, except multipart product-image uploads |
| Field naming | snake_case |
| Identifiers | Positive integer IDs |
| Currency | USD only |
| Money in JSON | Decimal strings with two decimal places, e.g. `"45.00"`; validate and calculate using decimal arithmetic, not floating-point |
| Dates | ISO 8601 UTC, e.g. `"2026-12-16T09:00:00Z"` |
| Enumerations | Uppercase strings |
| Nullable fields | Return `null` when absent |
| Pagination | `page=1&limit=20`; limit 1–100; stable order with ID as tie-breaker |
| Authentication | JWT in the HTTP-only `partline_session` cookie |
| Cart | React Context + localStorage; no server cart or cart endpoints |
| Payment | Cash on delivery (COD) only |
| API validation | Zod on backend; frontend validation is for user experience only |

Use HTTP methods consistently: GET reads; POST creates; PATCH partially updates; no hard deletion of historical marketplace data. All JSON examples use the fields and types specified here. Unspecified fields in PATCH requests remain unchanged. Reject unexpected writable fields, invalid enum values, malformed IDs, and invalid input. IDs and role/ownership are derived from the authenticated session where applicable, never from client claims.

### Successful response

All successful JSON responses use:

```json
{
  "success": true,
  "data": {
    "id": 5,
    "name": "Front Brake Pads"
  }
}
```

Collection responses include pagination (except short reference lists):

```json
{
  "success": true,
  "data": [{"id": 5, "name": "Front Brake Pads"}],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "total_pages": 1
  }
}
```

An empty collection returns HTTP 200 with `data: []`, `total: 0`, and `total_pages: 0`. A paginated list beyond the last page also returns an empty array, keeping the correct total. Reference lists return the same envelope with an array and no meta.

### Error response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please correct the invalid fields.",
    "details": [
      {"field": "items.0.quantity", "message": "Must be a positive integer."}
    ]
  }
}
```

`code` is a stable machine-readable string. `message` is suitable for display. `details` is optional: field validation uses an array of field/message pairs; checkout conflicts use the structured object defined in section 8. Do not expose stack traces, SQL statements, password hashes, credentials, or JWT secrets.

| HTTP status | Example error codes | Meaning |
|---|---|---|
| 200 | — | Successful read or update |
| 201 | — | Resource successfully created |
| 400 | VALIDATION_ERROR, INVALID_JSON | Invalid input or malformed request |
| 401 | AUTH_REQUIRED, INVALID_TOKEN, INVALID_CREDENTIALS | Missing/invalid/expired access token or invalid login |
| 403 | FORBIDDEN, ACCOUNT_SUSPENDED, SELLER_NOT_APPROVED | Authenticated but not permitted; suspended login also rejected |
| 404 | NOT_FOUND, PRODUCT_NOT_FOUND | Resource not found or deliberately hidden from non-owner |
| 409 | EMAIL_EXISTS, DUPLICATE_RESOURCE, PRICE_CHANGED, INSUFFICIENT_STOCK, PRODUCT_UNAVAILABLE, INVALID_STATUS_TRANSITION | Conflict with current state |
| 413 | FILE_TOO_LARGE | Image exceeds upload limit |
| 415 | UNSUPPORTED_MEDIA_TYPE | Unsupported request or image type |
| 429 | RATE_LIMITED | Too many requests |
| 500 | INTERNAL_ERROR | Unexpected server failure |

Any other errors must use the same JSON envelope. The frontend branches on HTTP status and error code, not the message.

## 2. Authentication and authorization

- Public routes do not require a JWT.
- Protected routes require a valid, unexpired JWT in `partline_session`. Login sets a one-hour, HTTP-only cookie with `SameSite=Lax` and `Path=/api`. In production the cookie also has `Secure` and requires HTTPS.
- Send `X-CSRF-Protection: 1` with requests that change state, including registration, login, logout, and multipart uploads. Requests without it receive `403 CSRF_REQUIRED`.
- The browser client sends requests with credentials. If the frontend and API use different origins on the same site, include the exact frontend origin in `CORS_ALLOWED_ORIGINS`.
- Verify the token and load the current database user on protected requests. Enforce current role and ACTIVE account status; do not rely solely on old JWT claims.
- Only CUSTOMER and SELLER roles may register. ADMIN accounts are seeded, not publicly registered.
- A pending or rejected seller can log in and manage their own personal/store profile, but cannot publish or manage listings or fulfill orders. Selling routes require an active user and APPROVED seller profile.
- Product owner means `products.seller_id` matches the authenticated seller profile ID. Order owner means `orders.customer_id` matches the current user ID. Seller order owner means `seller_orders.seller_id` matches the current seller profile ID.
- Use password hashing with Argon2id. Never return passwords or password_hash.
- Frontend route guards are for UI convenience; the backend must enforce every permission.
- `POST /auth/logout` clears the browser's session cookie. The JWT remains valid until it expires if a separate client already holds a copy.

| Access label | Meaning |
|---|---|
| Public | Guest or any user |
| Authenticated | Any active signed-in user |
| Customer | CUSTOMER role |
| Seller | SELLER role; profile-management exception above |
| Approved seller | Active SELLER + APPROVED profile |
| Admin | ADMIN role |

Example protected request:

```http
GET /api/auth/me HTTP/1.1
Cookie: partline_session=<signed-jwt>
```

## 3. Endpoint overview

Routes below are relative to `/api`. Request bodies and response data follow in later sections.

| Method | Route | Access | Success |
|---|---|---|---|
| GET | /health | Public | 200 |
| POST | /auth/register | Public | 201 |
| POST | /auth/login | Public | 200 |
| POST | /auth/logout | Public | 204 |
| GET | /auth/me | Authenticated | 200 |
| PATCH | /users/me | Authenticated | 200 |
| GET | /seller/profile | Seller | 200 |
| POST | /seller/profile | Seller | 201 |
| PATCH | /seller/profile | Seller | 200 |
| GET | /categories | Public | 200 |
| GET | /car-makes | Public | 200 |
| GET | /car-makes/:id/models | Public | 200 |
| GET | /products | Public | 200 |
| GET | /products/:id | Public | 200 |
| GET | /seller/products | Approved seller | 200 |
| GET | /seller/products/:id | Approved seller, owner | 200 |
| POST | /products | Approved seller | 201 |
| PATCH | /products/:id | Approved seller, owner | 200 |
| POST | /orders | Customer | 201 |
| GET | /orders | Customer | 200 |
| GET | /orders/:id | Customer, owner | 200 |
| GET | /seller/orders | Approved seller | 200 |
| GET | /seller/orders/:id | Approved seller, owner | 200 |
| PATCH | /seller/orders/:id/status | Approved seller, owner | 200 |
| GET | /seller/dashboard | Approved seller | 200 |
| GET | /admin/users | Admin | 200 |
| PATCH | /admin/users/:id/status | Admin | 200 |
| GET | /admin/sellers | Admin | 200 |
| PATCH | /admin/sellers/:id/approval | Admin | 200 |
| GET | /admin/categories | Admin | 200 |
| POST | /admin/categories | Admin | 201 |
| PATCH | /admin/categories/:id | Admin | 200 |
| GET | /admin/car-makes | Admin | 200 |
| POST | /admin/car-makes | Admin | 201 |
| PATCH | /admin/car-makes/:id | Admin | 200 |
| GET | /admin/car-models | Admin | 200 |
| POST | /admin/car-models | Admin | 201 |
| PATCH | /admin/car-models/:id | Admin | 200 |
| GET | /admin/products | Admin | 200 |
| GET | /admin/products/:id | Admin | 200 |
| PATCH | /admin/products/:id/status | Admin | 200 |
| GET | /admin/orders | Admin | 200 |
| GET | /admin/orders/:id | Admin | 200 |
| PATCH | /admin/seller-orders/:id/status | Admin | 200 |
| GET | /admin/dashboard | Admin | 200 |

No `/cart` or `/cart-items` endpoints. Product archiving/restoring is handled by PATCH, not DELETE.

## 4. Authentication and account profiles (CPM-25–33)

### GET /health

Public health check. No request body.

```json
{"success": true, "data": {"status": "ok"}}
```

### POST /auth/register

Request:

```json
{
  "name": "Omar Saleh",
  "email": "omar@example.com",
  "password": "ExamplePassword123!",
  "role": "CUSTOMER",
  "phone": "+96170000000"
}
```

Required: name (1–100 characters), email (valid, trimmed and lowercased, max 255), password (8 to 128 characters), role (CUSTOMER or SELLER). Phone is optional (max 20 characters). Email must be unique; duplicate returns 409 EMAIL_EXISTS. Store creation is separate for sellers. Registration does not log the user in automatically.

201 response data (User):

```json
{
  "id": 7,
  "name": "Omar Saleh",
  "email": "omar@example.com",
  "phone": "+96170000000",
  "role": "CUSTOMER",
  "status": "ACTIVE"
}
```

### POST /auth/login

Request:

```json
{"email": "omar@example.com", "password": "ExamplePassword123!"}
```

The 200 response sets the `partline_session` cookie and returns the session details.

```json
{
  "expires_in": 3600,
  "user": {
    "id": 7,
    "name": "Omar Saleh",
    "email": "omar@example.com",
    "phone": "+96170000000",
    "role": "CUSTOMER",
    "status": "ACTIVE"
  },
  "seller_profile": null
}
```

`seller_profile` is the SellerProfile object below or null if not created or not a seller. Use a generic 401 INVALID_CREDENTIALS for an incorrect email/password combination. Reject suspended users. Return the user's role and seller approval state so frontend can route correctly.

### POST /auth/logout

Send `X-CSRF-Protection: 1`. Returns `204 No Content` and expires the session cookie. Repeat requests succeed after the cookie has been cleared.

### GET /auth/me

No request body. 200 response data: `{"user": User, "seller_profile": SellerProfile | null}` (type notation). Returns fresh account information for authenticated users.

### PATCH /users/me

Request (both fields optional, at least one required):

```json
{"name": "Omar Saleh", "phone": "+96171000000"}
```

A phone value of null clears the optional phone. Only name and phone are editable. 200 response data: updated User object.

### GET, POST and PATCH /seller/profile

GET returns own SellerProfile or 404 if no profile exists. POST creates it once, after seller registration. PATCH updates only allowed store fields.

POST request; PATCH accepts any non-empty subset:

```json
{
  "store_name": "City Auto Parts",
  "phone": "+96171000000",
  "location": "Saida, Lebanon",
  "description": "New and used Japanese car parts."
}
```

Required on POST: store_name (max 150), phone (max 20), location (max 255). Description optional/nullable. The server assigns user_id and PENDING approval_status; duplicate profile returns 409. Approval is never writable by the seller.

Response data (SellerProfile):

```json
{
  "id": 3,
  "user_id": 8,
  "store_name": "City Auto Parts",
  "phone": "+96171000000",
  "location": "Saida, Lebanon",
  "description": "New and used Japanese car parts.",
  "approval_status": "PENDING"
}
```

Approval values: PENDING, APPROVED, REJECTED. Rejected sellers may update their profile and ask the admin to review it again; no separate workflow beyond the admin approval action is required.

## 5. Vehicle and category reference data (CPM-34–37, 47)

### GET /categories

Returns active categories. No body or pagination.

Representative response data:

```json
[
  {"id": 1, "name": "Brakes", "description": "Brake system parts", "is_active": true},
  {"id": 2, "name": "Electrical", "description": null, "is_active": true}
]
```

### GET /car-makes

Returns active vehicle makes. Representative data:

```json
[{"id": 1, "name": "Toyota", "is_active": true}]
```

### GET /car-makes/:id/models

Returns active models belonging to the requested active make. Unknown/inactive make: 404. Representative data:

```json
[{"id": 4, "make_id": 1, "name": "Corolla", "is_active": true}]
```

Year selection is a numeric frontend input/select; there is no separate years table or years endpoint. Vehicle compatibility is defined by the model and inclusive year range.

Admin management routes are documented in section 10.

## 6. Public product catalog (CPM-44–47)

### GET /products

Optional query parameters (combine with AND; search matches name OR part_number):

| Parameter | Type / allowed value |
|---|---|
| search | String, partial case-insensitive name or part number |
| category_id | Positive integer |
| condition | NEW or USED |
| min_price, max_price | Nonnegative decimal strings; min <= max |
| in_stock | true or false; omitted = both |
| make_id | Positive integer |
| model_id | Positive integer, must belong to make_id if both provided |
| year | Integer >= 1900; requires model_id |
| sort | newest (default), price_asc, price_desc |
| page, limit | Pagination |

Example:

```http
GET /api/products?search=brake&condition=NEW&model_id=4&year=2018&page=1&limit=20
```

Only ACTIVE products from ACTIVE users with APPROVED seller profiles and active categories appear. A zero-stock listing can appear with `stock: 0`, but cannot be purchased. Vehicle filters match a declared compatibility record, including the year range when specified; inactive vehicle references are excluded from matching. Do not duplicate a product when multiple compatibilities match.

200 response data: array of ProductSummary objects, with pagination meta.

ProductSummary example:

```json
{
  "id": 5,
  "name": "Front Brake Pads",
  "part_number": "04465-12790",
  "condition": "NEW",
  "price": "45.00",
  "stock": 8,
  "image_url": "/uploads/brake-pads.jpg",
  "status": "ACTIVE",
  "category": {"id": 1, "name": "Brakes"},
  "seller": {"id": 3, "store_name": "City Auto Parts", "location": "Saida, Lebanon"}
}
```

### GET /products/:id

Returns the ProductDetail object below. Hidden/inactive/ineligible products return 404. Zero-stock active listings can still be viewed.

```json
{
  "id": 5,
  "name": "Front Brake Pads",
  "description": "Replacement front brake pads for Toyota Corolla.",
  "part_number": "04465-12790",
  "condition": "NEW",
  "condition_notes": null,
  "price": "45.00",
  "stock": 8,
  "image_url": "/uploads/brake-pads.jpg",
  "status": "ACTIVE",
  "category": {"id": 1, "name": "Brakes"},
  "seller": {"id": 3, "store_name": "City Auto Parts", "location": "Saida, Lebanon"},
  "compatibilities": [
    {
      "id": 6,
      "car_model_id": 4,
      "car_make": "Toyota",
      "car_model": "Corolla",
      "year_from": 2014,
      "year_to": 2019
    }
  ],
  "created_at": "2026-12-16T08:00:00Z",
  "updated_at": "2026-12-16T08:00:00Z"
}
```

The UI must display that vehicle compatibility is seller-declared and should be verified before purchase. The image_url is a server-generated relative path; resolve it against the backend origin (not the /api prefix).

## 7. Seller product management (CPM-37–43)

### GET /seller/products

Returns only the seller's own listings, with pagination. Filters: search, category_id, condition, status (ACTIVE, ARCHIVED, REMOVED), page, limit. Response data: ProductSummary array, including hidden listings owned by the seller.

### GET /seller/products/:id

No body; returns ProductDetail, including the seller's inactive/archived/removed listing if owned. An ID belonging to another seller returns 404.

Unlike the public detail, the seller's compatibilities include rows whose model or make an admin has since archived. Each row also carries `car_make_id` and `is_active` (false when the model or its make is archived), so the edit form can show archived rows as saved values instead of selectable vehicles:

```json
{"id": 6, "car_model_id": 4, "car_make_id": 1, "car_make": "Toyota", "car_model": "Corolla", "year_from": 2014, "year_to": 2019, "is_active": true}
```

### POST /products

Use multipart/form-data:

- `data`: JSON string containing the fields below.
- `image`: one required image file.

Example value of the data field:

```json
{
  "name": "Used Toyota Alternator",
  "description": "Tested working original alternator.",
  "category_id": 2,
  "part_number": "27060-0T020",
  "condition": "USED",
  "condition_notes": "Minor scratches; tested working.",
  "price": "65.00",
  "stock": 1,
  "compatibilities": [
    {"car_model_id": 4, "year_from": 2014, "year_to": 2019}
  ]
}
```

Required: name (max 200), nonblank description, active category_id, condition (NEW/USED), positive DECIMAL(10,2) price, stock (nonnegative integer), image. part_number is optional (max 100). USED requires nonblank condition_notes and a seller-provided photo of that part showing its condition; NEW notes may be null. compatibilities optional (default empty array); validate active car_model_id, active make, no duplicate model/year ranges, and 1900 <= year_from <= year_to <= 32767. For reasonable UI defaults, restrict year selections to actual vehicle production years.

Accept JPG/JPEG, PNG, and WebP up to 5 MB. Validate both the declared media type and actual image content, generate safe filenames, and serve from the configured uploads/static directory. The seller must provide a photo of the actual part; file checks cannot guarantee photo authenticity. Do not accept arbitrary client image_url or seller_id.

201 response data: created ProductDetail. Server sets ACTIVE initial status and seller_id from the authenticated seller profile. Creating a listing and its compatibility rows should be atomic; clean up orphan uploads on failure.

### PATCH /products/:id

Use multipart/form-data with `data` (a non-empty JSON object containing the fields to change) and optional `image` (one replacement photo). Without an image, preserve the current image. Apply the create validation rules to the merged product; USED products require nonblank condition_notes and an image. When changing a NEW listing to USED, include a replacement image of the part.

```json
{
  "price": "60.00",
  "stock": 2,
  "condition_notes": "Tested and cleaned."
}
```

The `data` object may be empty when replacing only the image. Use the same JPG/JPEG, PNG, WebP and 5 MB image checks as POST. Sellers can edit only their own listings; removed listings are read-only.

When `compatibilities` is included, it replaces the full compatibility list atomically. An empty array removes all compatibilities. When absent, retain the existing list. Thus no dedicated compatibility subresource routes are needed.

The create rules apply to the replacement list, with one exception: a row already saved on the product, with the same model and years, may stay after an admin archives its model or make. New or changed rows require an active model and make. Invalid compatibility returns 400 with messages under `details.compatibilities`, for example "Starting year cannot exceed ending year" or "Each vehicle model and year range can be listed only once"; the saved list is left unchanged.

Archive:

```json
{"status": "ARCHIVED"}
```

Restore:

```json
{"status": "ACTIVE"}
```

Sellers may change ACTIVE <-> ARCHIVED only. An admin-REMOVED product is read-only for sellers; they cannot restore it. A restore requires valid active category and eligible seller. Never permanently delete product rows referenced by orders. Existing order item name, condition, and unit_price snapshots must never change when a listing is edited.

200 response data: updated ProductDetail.

## 8. Shopping cart and checkout (CPM-48–51)

### Frontend cart

Use React Context as the state source and localStorage to persist product_id and quantity; display information may be cached but is never authoritative. Guest cart uses its own storage key; signed-in customer carts use separate user-ID-scoped keys. On customer login, merge guest and existing customer lines by product_id, clear the guest cart only after successful persistence, and flag excessive quantities for review. Do not expose a different signed-in user's cart after logout or account switching. When a seller/admin logs in, do not expose a customer cart. Invalid or corrupted localStorage must be handled without crashing.

Fetch current details via GET /products/:id when opening cart/checkout; a 404 means unavailable, and zero stock means not purchasable. Show estimates grouped by seller, flag changed prices/stock, and never put recipient addresses, payment info or authentication secrets into cart storage. No cross-device cart synchronization.

Each stored cart line is `{"product_id": 5, "quantity": 2, "seen_price": "45.00"}`. `seen_price` is the unit price last shown to the shopper (on the product page, or when they accept a change in the cart); the cart compares it with the current price to flag a change. It is display data only. Cart totals use current prices, leave out unavailable, out-of-stock and over-stock lines, and are labelled as estimates; the server's checkout total is authoritative.

### POST /orders

Customer authentication required. Send one item per product (merge duplicates in React; backend rejects duplicate product IDs). Item product_id and quantity are required. Optional expected_unit_price allows change detection, not client price control. The frontend should send the price last displayed to the customer for every item.

Request:

```json
{
  "items": [
    {"product_id": 5, "quantity": 2, "expected_unit_price": "45.00"},
    {"product_id": 12, "quantity": 1, "expected_unit_price": "65.00"}
  ],
  "recipient_name": "Omar Saleh",
  "recipient_phone": "+96170000000",
  "shipping_address": "Saida, Lebanon, Main Street, Building 10",
  "notes": "Call before delivery."
}
```

Validation:
- items must be a nonempty array, with positive integer product_id and quantity; reject duplicates and invalid quantities with 400.
- recipient_name: required, nonblank, max 100 characters; recipient_phone: required, nonblank, max 20; shipping_address: required, nonblank; notes optional/nullable.
- expected_unit_price, when supplied, must be a positive valid decimal money string. No customer_id, seller_id, total_amount, unit_price, status, or payment fields writable by client. COD is assigned by server.
- Without expected prices, the backend uses current authoritative prices. The frontend must normally supply known expected prices to detect changes.
- Checkout is all-or-nothing: if any line fails, create no orders and deduct no stock.

Backend flow:
1. Begin database transaction; lock requested product rows in consistent ID order or use an equivalent atomic stock mechanism.
2. Validate every product exists, listing ACTIVE, category active, seller APPROVED and user ACTIVE, and requested quantity <= current stock. Coordinate changes to seller/category eligibility with the checkout transaction so validation cannot use stale eligibility.
3. Compare any expected_unit_price to the locked current database price. If different, roll back and return PRICE_CHANGED for customer confirmation.
4. Compute every line total, seller subtotal and overall total from database prices using decimal arithmetic. Use the customer ID from authentication.
5. Insert one orders row, one seller_orders row per seller with PENDING status, and one order_items row per product. Snapshot product_name, product_condition, quantity and unit_price.
6. Deduct stock atomically; prevent negative stock. If anything fails, roll back the entire transaction.
7. Commit and return 201 only after success. Frontend clears its cart only after a confirmed 201, and navigates to the order confirmation.

201 response data (CustomerOrderDetail):

```json
{
  "id": 100,
  "customer_id": 7,
  "recipient_name": "Omar Saleh",
  "recipient_phone": "+96170000000",
  "shipping_address": "Saida, Lebanon, Main Street, Building 10",
  "notes": "Call before delivery.",
  "payment_method": "COD",
  "total_amount": "155.00",
  "payable_amount": "155.00",
  "created_at": "2026-12-16T10:00:00Z",
  "seller_orders": [
    {
      "id": 201,
      "seller": {"id": 3, "store_name": "City Auto Parts"},
      "subtotal": "90.00",
      "status": "PENDING",
      "items": [
        {
          "id": 301,
          "product_id": 5,
          "product_name": "Front Brake Pads",
          "product_condition": "NEW",
          "quantity": 2,
          "unit_price": "45.00",
          "line_total": "90.00"
        }
      ]
    },
    {
      "id": 202,
      "seller": {"id": 9, "store_name": "Auto Spares"},
      "subtotal": "65.00",
      "status": "PENDING",
      "items": [
        {
          "id": 302,
          "product_id": 12,
          "product_name": "Used Toyota Alternator",
          "product_condition": "USED",
          "quantity": 1,
          "unit_price": "65.00",
          "line_total": "65.00"
        }
      ]
    }
  ]
}
```

payable_amount is derived from non-CANCELLED seller subtotals. Original total_amount and seller subtotals remain unchanged. No payment gateway, shipping fees or tax calculation in the MVP.

Implementation notes (CPM-51):
- The transaction locks the customer's user row (shared), then the product rows in ascending ID order (`FOR UPDATE`), then the categories, seller profiles and seller users (shared, in ID order). Admin updates to those rows wait for the order to commit, and checkouts that share products queue instead of deadlocking.
- Conflicts are checked in this order: PRODUCT_UNAVAILABLE, then INSUFFICIENT_STOCK, then PRICE_CHANGED. Each 409 lists every affected line.
- In PRICE_CHANGED details, `expected_unit_price` is null for a line sent without one.
- Money is computed in exact integer cents from the database NUMERIC values. A total above 9,999,999,999.99 (the NUMERIC(12,2) limit) returns 400.
- A customer whose account is no longer active receives 403. `notes` that are blank are stored as null.

#### Price change conflict

409 response example (if product 5 changed from $45 to $50):

```json
{
  "success": false,
  "error": {
    "code": "PRICE_CHANGED",
    "message": "Some prices changed. Review the updated total before placing your order.",
    "details": {
      "items": [
        {
          "product_id": 5,
          "quantity": 2,
          "expected_unit_price": "45.00",
          "current_unit_price": "50.00",
          "line_total": "100.00"
        },
        {
          "product_id": 12,
          "quantity": 1,
          "expected_unit_price": "65.00",
          "current_unit_price": "65.00",
          "line_total": "65.00"
        }
      ],
      "total_amount": "165.00"
    }
  }
}
```

The frontend preserves the cart, shows the changed price and new total, and asks the customer to confirm. Only after explicit confirmation, resubmit POST /orders with the new expected_unit_price values. The backend repeats validation and price comparison; do not add a bypass flag.

#### Insufficient stock conflict

```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Some products do not have enough stock.",
    "details": {
      "items": [{"product_id": 5, "requested_quantity": 2, "available_stock": 1}]
    }
  }
}
```

HTTP 409 PRODUCT_UNAVAILABLE uses details.items with product_id and reason (NOT_FOUND, INACTIVE_LISTING, or INELIGIBLE_SELLER_OR_CATEGORY). Do not create an order on conflict. Prompt the customer to adjust/remove the affected line; retain other cart items.

#### Duplicate submissions

Disable checkout while a submission is in flight, and do not automatically retry POST /orders after a timeout or uncertain network result. On ambiguous failure, retain the cart and tell the customer to check order history before trying again. Concurrent stock checks are still required. With the existing 10-table schema this basic safeguard is not a durable exactly-once guarantee: full server-side idempotency keys would require an additional agreed design/schema change. Do not silently introduce a cart or idempotency table.

## 9. Orders and status changes (CPM-52–55)

### GET /orders

Customer only. No body. Query: page, limit. Return customer-owned orders, newest first. Response data: paginated array of CustomerOrderSummary objects, e.g.:

```json
[
  {
    "id": 100,
    "created_at": "2026-12-16T10:00:00Z",
    "total_amount": "155.00",
    "payable_amount": "155.00",
    "payment_method": "COD",
    "seller_orders": [
      {"id": 201, "seller": {"id": 3, "store_name": "City Auto Parts"}, "subtotal": "90.00", "status": "PENDING", "item_count": 2},
      {"id": 202, "seller": {"id": 9, "store_name": "Auto Spares"}, "subtotal": "65.00", "status": "PENDING", "item_count": 1}
    ]
  }
]
```

`item_count` is the number of units in that seller's part of the order (the sum of its item quantities). Orders placed at the same moment are ordered by ID, newest first, so pages never overlap. `payable_amount` leaves out cancelled seller orders, like CustomerOrderDetail.

### GET /orders/:id

Returns CustomerOrderDetail (section 8), including delivery details and historical items. An order belonging to another customer returns 404. Track separate seller statuses; there is no independent overall order status column.

### GET /seller/orders

Approved seller only. No body. Query: status (PENDING, CONFIRMED, SHIPPED, DELIVERED, CANCELLED), page, limit. Return only seller_orders owned by the authenticated seller, newest first, using SellerOrderDetail objects (below), with pagination.

### GET /seller/orders/:id

The ID is a seller_orders.id, not an orders.id. Returns only the seller's portion, with necessary delivery information. Non-owned IDs return 404.

SellerOrderDetail example:

```json
{
  "id": 201,
  "order_id": 100,
  "status": "PENDING",
  "subtotal": "90.00",
  "payment_method": "COD",
  "recipient_name": "Omar Saleh",
  "recipient_phone": "+96170000000",
  "shipping_address": "Saida, Lebanon, Main Street, Building 10",
  "notes": "Call before delivery.",
  "created_at": "2026-12-16T10:00:00Z",
  "items": [
    {
      "id": 301,
      "product_id": 5,
      "product_name": "Front Brake Pads",
      "product_condition": "NEW",
      "quantity": 2,
      "unit_price": "45.00",
      "line_total": "90.00"
    }
  ]
}
```

Do not return other sellers' items or subtotals to sellers.

### PATCH /seller/orders/:id/status

Request:

```json
{"status": "CONFIRMED"}
```

200 response data: updated SellerOrderDetail. Allowed transitions:

| Current status | Next allowed status |
|---|---|
| PENDING | CONFIRMED or CANCELLED |
| CONFIRMED | SHIPPED or CANCELLED |
| SHIPPED | DELIVERED |
| DELIVERED | None |
| CANCELLED | None |

A request to set the existing status returns the existing order unchanged (no side effects). Other invalid transitions return 409 INVALID_STATUS_TRANSITION. Cancellation before shipment must lock the seller order, restore all corresponding product quantities exactly once, and set CANCELLED in the same transaction. Seller order status changes never modify other sellers' portions. Admins use the separate admin route in section 10.

If restoring stock would exceed a listing's stock limit, cancellation returns 409 STOCK_LIMIT_EXCEEDED and leaves the order and stock unchanged. Lower the listing's stock and retry.

## 10. Admin management (CPM-32–36, 55, 58)

All routes here require ADMIN role. List routes are paginated unless noted; IDs refer to the entity named in the route. Responses are wrapped in the standard envelope.

### Users and seller approval

| Route | Request | Response data |
|---|---|---|
| GET /admin/users | Query: search (name/email), role, status, page, limit | Array of User |
| PATCH /admin/users/:id/status | `{"status":"SUSPENDED"}` or `{"status":"ACTIVE"}` | Updated User |
| GET /admin/sellers | Query: search (store/name/email), approval_status, page, limit | Array of SellerApplication |
| PATCH /admin/sellers/:id/approval | `{"approval_status":"APPROVED"}` or `{"approval_status":"REJECTED"}` | Updated SellerApplication |

The status endpoint targets only CUSTOMER and SELLER accounts; it does not suspend admins. Suspended accounts cannot perform authenticated operations; their listings are hidden. Seller approval route uses seller_profiles.id. Only admins may approve/reject; approval requires an active underlying user. Unapproved sellers cannot publish products. Changing approval must restrict subsequent sales immediately. Admin may set a previously rejected application to APPROVED after review.

SellerApplication response data:

```json
{
  "id": 3,
  "user_id": 8,
  "store_name": "City Auto Parts",
  "phone": "+96171000000",
  "location": "Saida, Lebanon",
  "description": "New and used Japanese car parts.",
  "approval_status": "APPROVED",
  "user": {
    "id": 8,
    "name": "Ali Mansour",
    "email": "ali@example.com",
    "phone": null,
    "role": "SELLER",
    "status": "ACTIVE"
  }
}
```

### Category management

| Route | Request | Response data |
|---|---|---|
| GET /admin/categories | Query: search, is_active, page, limit | Category array |
| POST /admin/categories | `{"name":"Brakes","description":"Brake system parts"}` | Created Category |
| PATCH /admin/categories/:id | Any subset of name, description, is_active | Updated Category |

Category object: `{"id":1,"name":"Brakes","description":"Brake system parts","is_active":true}`. Unique nonblank name max 100; description optional/nullable; active defaults true on creation. Archive with `{"is_active":false}`; restore with true. No hard delete.

### Vehicle make management

| Route | Request | Response data |
|---|---|---|
| GET /admin/car-makes | Query: search, is_active, page, limit | CarMake array |
| POST /admin/car-makes | `{"name":"Toyota"}` | Created CarMake |
| PATCH /admin/car-makes/:id | Any subset of name, is_active | Updated CarMake |

CarMake object: `{"id":1,"name":"Toyota","is_active":true}`. Unique nonblank name max 100. Archive with is_active false; models under archived makes are excluded from public reference lists and compatibility filtering.

### Vehicle model management

| Route | Request | Response data |
|---|---|---|
| GET /admin/car-models | Query: make_id, search, is_active, page, limit | CarModel array |
| POST /admin/car-models | `{"make_id":1,"name":"Corolla"}` | Created CarModel |
| PATCH /admin/car-models/:id | Any subset of name, is_active | Updated CarModel |

CarModel object: `{"id":4,"make_id":1,"name":"Corolla","is_active":true}`. Existing active make required on creation; name nonblank max 100; (make_id, name) unique. Do not change a model's manufacturer after creation, as that would change historical compatibility meaning. Archive with is_active false; preserve linked compatibility records. Restore only under active make. Duplicate reference names return 409 DUPLICATE_RESOURCE.

### Product moderation

| Route | Request | Response data |
|---|---|---|
| GET /admin/products | Query: search, seller_id, category_id, condition, status, page, limit | ProductSummary array |
| GET /admin/products/:id | No body | ProductDetail |
| PATCH /admin/products/:id/status | `{"status":"REMOVED"}` | Updated ProductDetail |

Admin can remove any listing while preserving order history; sellers cannot restore a removed listing. Admin restoration is outside this MVP unless the team explicitly adds it.

### Marketplace orders

| Route | Request | Response data |
|---|---|---|
| GET /admin/orders | Query: status, page, limit | AdminOrderSummary array |
| GET /admin/orders/:id | No body | AdminOrderDetail |
| PATCH /admin/seller-orders/:id/status | `{"status":"CANCELLED"}` (or another legal next status) | Updated SellerOrderDetail |

AdminOrderSummary = CustomerOrderSummary from section 9 with added `customer: {"id":7,"name":"Omar Saleh"}`. AdminOrderDetail = CustomerOrderDetail from section 8 with the same added customer object. The status filter matches orders having at least one seller order of that status; include all portions in returned data. Use the same transition and stock-restoration logic as section 9.

## 11. Dashboard endpoints (CPM-56–57)

### GET /seller/dashboard

Approved seller only. No parameters or body.

```json
{
  "product_count": 14,
  "low_stock_count": 3,
  "out_of_stock_count": 1,
  "pending_order_count": 4,
  "delivered_sales_total": "820.00"
}
```

Response data definitions: own non-REMOVED product_count includes archived listings; low_stock_count counts own ACTIVE listings with stock 1–3, out_of_stock_count counts own ACTIVE listings with stock 0; pending_order_count counts PENDING seller orders only; delivered_sales_total sums subtotals of DELIVERED seller orders only (COD sales, not a verified payment balance). All metrics lifetime, scoped to authenticated seller.

### GET /admin/dashboard

Admin only. No parameters or body.

```json
{
  "user_count": 22,
  "seller_count": 4,
  "pending_seller_count": 2,
  "active_listing_count": 19,
  "order_count": 18
}
```

Response data definitions: user_count all users; seller_count all SELLER accounts; pending_seller_count PENDING seller profiles; active_listing_count purchasable-or-zero-stock visible listings (same visibility as public catalog); order_count all orders. No charting/reporting APIs required.

## 12. Integration checklist

### Backend developers

- [ ] Create shared response utilities, error middleware and Zod schemas.
- [ ] Implement protected routes using JWT, role and ownership checks.
- [ ] Use the v2 database names and enum values.
- [ ] Verify image upload and serving; never trust client seller_id or prices.
- [ ] Test checkout transaction, price changes, insufficient stock, unauthorized access, concurrent last-unit purchase and pre-shipment cancellation.

### Frontend developers

- [ ] Use one API client with the configured base URL, credentials, and CSRF header for writes.
- [ ] Define TypeScript types for response envelopes and the shared objects in this document.
- [ ] Handle loading, empty results, validation errors, 401/403, 404, 409 and network failures.
- [ ] Use React Context + localStorage for the cart; separate guest/user keys.
- [ ] Send expected prices and handle changed price confirmation; clear cart only after 201.
- [ ] Prevent repeated checkout clicks; avoid automatic POST retries.
- [ ] Render actual seller order status and historical prices.

### Minimum API tests before integration

| Test | Expected outcome |
|---|---|
| Register duplicate email | 409 EMAIL_EXISTS |
| Register as ADMIN | 400 VALIDATION_ERROR |
| Missing/expired token | 401 |
| Suspended account or unapproved seller attempts protected selling | 403 |
| Customer accesses admin endpoint | 403 |
| Seller edits another seller's listing | 404 |
| USED listing missing notes or required image | 400 |
| Catalog combines condition/vehicle/year/price filters | Correct matching products, no duplicates |
| Empty cart, nonpositive quantity, duplicate product IDs | 400 |
| Checkout with client-supplied total/seller ID | 400; no order created |
| Product disappears or seller becomes ineligible | 409 PRODUCT_UNAVAILABLE; no stock deduction |
| Checkout exceeds stock | 409 INSUFFICIENT_STOCK; no partial order |
| Expected price differs from database | 409 PRICE_CHANGED; ask customer to confirm |
| Valid multi-seller checkout | 201; one order, multiple seller orders; correct totals and stock |
| Two concurrent orders compete for last unit | At most one succeeds; stock cannot become negative |
| Seller tries to read another seller's order | 404 |
| Cancel before shipment twice | Stock restored once only |
| Invalid status transition | 409 INVALID_STATUS_TRANSITION |
| Failed checkout / successful checkout | Cart retained / cart cleared |

## 13. Scope and team approval

Out of scope: payment gateway, reviews, chat, wishlist, cross-device cart, real-time shipping integration, returns after shipment, server-side refresh sessions, and durable exactly-once checkout idempotency.

The contract uses the current SQL v2 schema and Jira MVP scope. Proposed implementation conventions to approve: access-token lifetime, decimal strings, pagination, multipart product uploads (5 MB), embedded compatibility replacement, PATCH archiving, low-stock threshold, guest-cart merge, and the price-confirmation payload. Confirm the backend port and existing health route before implementation.

| Reviewer | Approval |
|---|---|
| Ahmad Ghuneim | Pending |
| Bilal Yassin | Pending |
| Louay Abou Merhi | Pending |

**CPM-18 is done when:** the team reviews this file, agrees on contracts, commits it under docs/API.md, and merges the documentation pull request. Change this document together whenever an API contract changes.
