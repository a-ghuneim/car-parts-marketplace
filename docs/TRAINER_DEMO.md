# PartLine trainer demonstration

Use a fresh local demo database for the live walkthrough. Plan for about 10 minutes, with the admin, seller, and customer in separate browser profiles so each can stay signed in.

## Opening overview

**Architecture.** React and TypeScript render the storefront and dashboards. Express routes requests through authentication and authorization, Zod validation, controllers, and services. Knex reads and writes PostgreSQL. The browser stores the cart in React Context and `localStorage`. Checkout uses a customer session and a database transaction to verify eligibility, prices, and stock before creating an order.

```mermaid
flowchart LR
    Browser["React storefront and dashboards"] --> Express["Express API and role checks"]
    Browser --- Cart["Browser cart in localStorage"]
    Express --> Knex["Services and Knex"]
    Knex --> DB[("PostgreSQL")]
```

**ERD.** In the ten-table v2 schema, a seller profile owns listings and a product links to a vehicle model through a year range. One customer order can contain several seller orders. Each seller order holds the historical item prices and its own fulfillment status. [Open the ERD](ERD.md).

**Jira.** Show the board’s **To Do → In Progress → In Review → Done** workflow. Point to compatibility filtering (CPM-47), transactional checkout (CPM-51), customer order history (CPM-52), seller status controls (CPM-54), and the trainer walkthrough (CPM-62). [CPM board](https://ahmadmghuneim.atlassian.net/jira/software/projects/CPM/boards/2) · [Demo issue](https://ahmadmghuneim.atlassian.net/browse/CPM-62)

**API.** Use the endpoints below to connect the screens to the code. [Open the API contract](API.md).

| Screen | Main API calls |
| --- | --- |
| Seller applications and publishing | `POST /api/seller/profile`, `PATCH /api/admin/sellers/:id/approval`, `POST /api/products` |
| Catalog and compatibility | `GET /api/car-makes/:id/models`, `GET /api/products` with make, model, year, and condition filters |
| Checkout, fulfillment, and tracking | `POST /api/orders`, `PATCH /api/seller/orders/:id/status`, `GET /api/orders/:id` |

## Before presenting

1. Follow the [clean-clone setup](../README.md#start-from-a-clean-clone) on the presentation machine. Check [API readiness](http://localhost:3001/api/health/ready) and open the [storefront](http://localhost:5173). A fresh demo has 21 listings, eight categories, three approved sellers, and five orders.
2. Use the [local seed sign-in instructions](../backend/src/database/seeds/README.md#demo-sign-in) for `admin@marketplace.test` and `customer1@marketplace.test`. In a separate browser profile, register `trainer.seller@marketplace.test` as a **Seller** using a disposable password. Sign in and **Save store** with the name **Trainer Garage**, phone `555-0100`, and location **Beirut**. Stop when the store shows **Pending**. The seeded sellers are already approved.
3. Open the Jira board, ERD, and API contract. Keep the two upload images and the [fallback screenshots](#fallback) handy. Use the bundled illustrations for the local walkthrough. An actual used listing requires a photo of the part.

## Live walkthrough

### 1. Approve the seller

On the seller profile, show **Pending**. In the admin dashboard, open **Seller applications**, find **Trainer Garage**, and choose **Approve**. Confirm the prompt and show **Approved**. Back in the seller profile, reload the page before opening [Create product](http://localhost:5173/dashboard/listings/new) so it picks up the new approval.

### 2. Publish a new and a used part

Choose **Create product** for each listing. Use **Brakes** for the category and enter a short description for both. Under **Compatible vehicles**, choose **Add compatible vehicle**, then **Toyota**, **Corolla**, and the inclusive range **2014–2018**.

| Field | New listing | Used listing |
| --- | --- | --- |
| Name | Trainer Demo Front Brake Pads | Trainer Demo Rear Brake Caliper |
| Part number | TRAINER-NEW | TRAINER-USED |
| Condition | New | Used |
| Price and stock | 45.00 USD, 5 units | 65.00 USD, 2 units |
| Condition notes | Leave blank | Tested working, with light cosmetic wear. |
| Demo image | [Brake pads](../backend/assets/demo-products/demo-1001.webp) | [Brake caliper](../backend/assets/demo-products/demo-1002.webp) |

Show both active rows in **My listings**, with the correct condition and photo.

### 3. Filter the catalog and place a COD order

In the customer profile, start as a guest. Open **Shop parts**, search for `Trainer Demo`, select **Toyota → Corolla → 2016**, and show the two matching listings. Toggle **New** and **Used** to show one result each. Switch to **2020** to show the exclusion, then restore **2016** and **Any condition**.

Add one of each part. Open the cart and refresh to show browser persistence. Choose **Proceed to checkout**, then **Log in to check out** as the seeded customer. Show that the guest items carried over. Enter **Demo Customer**, `555-0101`, and **12 Example Street, Beirut**. Place the order, point out the **$110** COD total, and remember its order number. The cart clears once the order is confirmed.

### 4. Fulfill and track the order

In the seller dashboard, open **Orders** and select the order number. Choose **Confirm order**, **Mark as shipped**, and **Mark as delivered**. In the customer profile, use **Track this order** or **My orders**, then use **Refresh status** on the order detail page after each update. If time allows, show the same order under the admin’s **Orders**.

Close by stating the MVP limits. Cart data stays in the current browser. Payment is cash on delivery only. If checkout loses its response, the customer checks order history before retrying because the API has no durable duplicate-submission protection.

## Fallback

If the new seller or upload step fails during the presentation, continue locally with `seller3@marketplace.test`. Search for **Sunny** and filter **Nissan → Sunny → 2017**. The seed includes the new **Sunny Wheel hub bearing** and the used **Sunny Starter motor**, both owned by that seller. Use those listings for checkout and fulfillment.

If rapid retries return HTTP 429, wait for the API’s rate-limit window to reset before resuming the affected step.

If the application is unavailable, open these captures from the local rehearsal in order.

1. [Admin approval](trainer-demo/seller-approval.jpg)
2. [New and used listings](trainer-demo/seller-listings.jpg)
3. [Compatibility filters](trainer-demo/catalog-filters.jpg)
4. [COD checkout confirmation](trainer-demo/checkout-confirmation.jpg)
5. [Customer delivery tracking](trainer-demo/customer-tracking.jpg)

## Team rehearsal

Each teammate should run the clean-clone setup once, confirm readiness and demo sign-in, and rehearse their part using the same fixture values. Run the [frontend build and PostgreSQL-enabled backend tests](../README.md#build-and-verify) and review the demo PR. If you need another fresh run, seed only the disposable demo database and use a fresh browser profile or clear that storefront’s stored cart.
