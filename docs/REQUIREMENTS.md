# Car Parts Marketplace — Project Requirements & Scope

## 1. Project Overview

The Car Parts Marketplace is a multi-vendor web application that connects automotive spare parts sellers with customers looking to purchase new and second-hand car parts.

The platform simplifies finding spare parts by providing product search, vehicle compatibility filtering, inventory management and online ordering.

## 2. Project Objectives

- Provide a centralized marketplace for automotive spare parts.
- Support both new and second-hand products.
- Allow multiple sellers to manage their listings.
- Help customers find compatible spare parts.
- Provide a complete purchasing and order management workflow.
- Demonstrate full-stack development, relational database design and Agile project management.

## 3. Project Team

| Member | Role |
|---|---|
| Ahmad Ghuneim | Team Leader & Full-Stack Developer |
| Bilal Yassin | Full-Stack Developer |
| Louay Abou Merhi | Full-Stack Developer |

## 4. User Roles

### Guest
- Browse products.
- Search and filter products.
- View product details.
- Register as a customer or seller.

### Customer
- Manage personal profile.
- Browse new and second-hand parts.
- Filter products by vehicle compatibility.
- Manage shopping cart.
- Place orders using cash on delivery.
- View order history and track order status.

### Seller
- Manage store profile.
- Submit account for administrator approval.
- Create, edit and archive product listings.
- Upload product images.
- Specify product condition and vehicle compatibility.
- Manage prices and inventory.
- Manage received orders.
- View seller dashboard.

### Administrator
- Manage customer and seller accounts.
- Approve or reject sellers.
- Manage product categories.
- Manage vehicle manufacturers and models.
- Moderate product listings.
- View marketplace orders and statistics.

## 5. Functional Requirements

- FR-01: User registration, login and logout.
- FR-02: Role-based access control.
- FR-03: User and seller profile management.
- FR-04: Seller approval and account management.
- FR-05: Spare parts category management.
- FR-06: Vehicle manufacturer and model management.
- FR-07: Product listing management.
- FR-08: New and second-hand product conditions.
- FR-09: Product image uploads.
- FR-10: Vehicle compatibility management.
- FR-11: Product catalog, search and filtering.
- FR-12: Browser-local cart management using React Context and `localStorage` (CPM-14 revision).
- FR-13: Authenticated customer checkout with server-side validation and cash on delivery.
- FR-14: Multi-seller order management.
- FR-15: Inventory and stock validation.
- FR-16: Customer order history and tracking.
- FR-17: Administrator and seller dashboards.

### Cart and checkout scope (CPM-14 revision)

- React Context manages the cart. `localStorage` persists product IDs, quantities, and last-seen prices per browser and storefront origin. A signed-in customer has a separate local cart keyed by user ID. On login, guest items merge into that customer's cart. The [10-table schema](ERD.md) has no `carts` or `cart_items` tables, and there are no cart API endpoints.
- Guests can browse and build a cart. Only an authenticated, active customer can submit checkout through `POST /api/orders`. The browser fetches current listing information for review. The [checkout API](API.md#post-orders) validates the delivery details, requested quantities, listing and seller eligibility, current stock, and any expected prices.
- The server uses database prices to calculate totals and saves the order, each seller's portion, the historical item details, and the stock deductions in a transaction. A failed checkout keeps the cart. A confirmed order clears it.

## 6. Non-Functional Requirements

- NFR-01: Responsive frontend design.
- NFR-02: Secure password hashing and authentication.
- NFR-03: Backend authorization and ownership validation.
- NFR-04: Frontend and backend input validation.
- NFR-05: Normalized relational database.
- NFR-06: Database transactions for checkout and stock management.
- NFR-07: Consistent REST API responses and error handling.
- NFR-08: Maintainable and modular code structure.
- NFR-09: Git-based version control and code review.
- NFR-10: Project installation and API documentation.

## 7. Business Rules

- Only approved and active sellers can publish products.
- Products must be classified as NEW or USED.
- Second-hand products require condition notes and an actual photograph.
- Sellers can manage only their own products and orders.
- Product prices must be greater than zero.
- Stock quantities cannot be negative.
- Out-of-stock products cannot be purchased.
- Archived and removed products cannot be purchased.
- Product compatibility is manually specified by sellers.
- A product can be compatible with multiple vehicles.
- An order can contain products from multiple sellers.
- Historical order prices must remain unchanged.
- Stock deduction and order creation must be transactional.
- Cash on delivery is the only supported payment method.

## 8. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Plain CSS (custom design system with CSS variables) |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL |
| Query Builder | Knex.js |
| Authentication | JWT and Argon2id |
| Validation | Zod |
| Environment | Docker |
| Version Control | GitHub |
| Project Management | Jira |
| Database Design | DrawDB |
| API Testing | Postman |

## 9. Out-of-Scope Features

### MVP limitations

- Cart persistence is limited to the current browser profile and storefront origin. Clearing browser data removes the cart. Signing in from another browser or device does not bring it over.
- Checkout has no durable server-side idempotency. The UI prevents repeat clicks while a submission is pending. If the outcome is uncertain, customers should check order history before resubmitting.
- Cash on delivery is the only payment method. The app records order and fulfillment status and does not process payments online.

The following features will not be implemented during the initial release:

- Online payment gateways.
- Mobile applications.
- Real-time customer and seller messaging.
- Artificial intelligence.
- Automated VIN decoding.
- External automotive compatibility APIs.
- Delivery company integrations.
- Seller commission and payout systems.
- Advanced analytics.
- Wishlist and product reviews.
- Advanced warranty and return management.

## 10. Project Timeline

Start date: December 14, 2026.

End date: December 25, 2026.

Duration: 10 working days.

Working hours: 9:00 AM–4:00 PM.

Lunch break: 12:00 PM–1:00 PM.

Total team working capacity: 180 hours.

### Sprint 1 — December 14–18

Project initialization, database design, authentication, user management, vehicle management and initial product listings.

### Sprint 2 — December 21–25

Product catalog, filtering, shopping cart, checkout, order management, dashboards, integration, testing and documentation.

## 11. Final Deliverables

- Project requirements document.
- [PostgreSQL v2 entity relationship diagram](ERD.md).
- Database migrations and seeders.
- Functional REST API.
- Responsive React frontend.
- GitHub repository.
- Organized Jira project and sprint board.
- [REST API contract](API.md).
- [Project README and local setup](../README.md).
- Final presentation and live demonstration.

## 12. Project Acceptance

The project will be considered successfully delivered when a customer can register, find a compatible new or second-hand spare part, add it to their cart, place an order and track its status, while sellers and administrators can perform their respective management operations.
