# PostgreSQL v2 ERD

The [Knex migrations](../backend/src/database/migrations/README.md) define these ten application tables. Knex also creates its own migration tracking tables.

```mermaid
erDiagram
    users ||..o| seller_profiles : owns
    users ||..o{ orders : places
    seller_profiles ||..o{ products : lists
    categories ||..o{ products : classifies
    car_makes ||..o{ car_models : includes
    car_models ||..o{ product_compatibilities : fits
    products ||..o{ product_compatibilities : declares
    orders ||..o{ seller_orders : groups
    seller_profiles ||..o{ seller_orders : fulfills
    seller_orders ||..o{ order_items : contains
    products ||..o{ order_items : references

    users {
        integer id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar phone "nullable"
        varchar role
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }
    seller_profiles {
        integer id PK
        integer user_id FK, UK
        varchar store_name
        varchar phone
        varchar location
        text description "nullable"
        varchar approval_status
        timestamptz created_at
        timestamptz updated_at
    }
    categories {
        integer id PK
        varchar name UK
        text description "nullable"
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    car_makes {
        integer id PK
        varchar name UK
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    car_models {
        integer id PK
        integer make_id FK
        varchar name
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    products {
        integer id PK
        integer seller_id FK
        integer category_id FK
        varchar name
        text description
        varchar part_number "nullable"
        varchar condition
        text condition_notes "nullable for new listings"
        numeric price "10 digits, 2 decimal places"
        integer stock
        text image_url
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }
    product_compatibilities {
        integer id PK
        integer product_id FK
        integer car_model_id FK
        smallint year_from
        smallint year_to
        timestamptz created_at
    }
    orders {
        integer id PK
        integer customer_id FK
        varchar recipient_name
        varchar recipient_phone
        text shipping_address
        numeric total_amount "12 digits, 2 decimal places"
        varchar payment_method
        text notes "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    seller_orders {
        integer id PK
        integer order_id FK
        integer seller_id FK
        numeric subtotal "12 digits, 2 decimal places"
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }
    order_items {
        integer id PK
        integer seller_order_id FK
        integer product_id FK
        varchar product_name
        varchar product_condition
        integer quantity
        numeric unit_price "10 digits, 2 decimal places"
        timestamptz created_at
    }
```

## Constraints and checkout

- Unique column groups are `car_models(make_id, name)`, `product_compatibilities(product_id, car_model_id, year_from, year_to)`, `seller_orders(order_id, seller_id)`, and `order_items(seller_order_id, product_id)`. The diagram marks single-column unique keys with `UK`.
- The database checks lowercase roles, statuses and conditions, normalized email, positive prices and quantities, nonnegative stock, and valid compatibility years. Stored payment method is `cash_on_delivery`. The API represents it as `COD`.
- Checkout creates one order, one seller order per participating seller, and one item per purchased product. Each item snapshots the name, condition, unit price, and quantity. Fulfillment status lives on each seller order. Payable amount is derived from the subtotals of seller orders that have not been cancelled.
- Foreign keys restrict deletion except for the relationship from products to their compatibility rows, which cascades. Historical orders and order items keep their references.
- The cart persists in browser storage. The v2 schema has no `carts` or `cart_items` tables.

See the [checkout contract](API.md#post-orders) for validation, stock updates, and the order response.
