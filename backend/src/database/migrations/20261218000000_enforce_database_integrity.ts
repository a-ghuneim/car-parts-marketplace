import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    UPDATE users SET email = lower(regexp_replace(email, '^[[:space:]]+|[[:space:]]+$', '', 'g'))
    WHERE email <> lower(email) OR email ~ '^[[:space:]]|[[:space:]]$';

    ALTER TABLE users
      ADD CONSTRAINT users_email_normalized_check
        CHECK (email = lower(email) AND email <> '' AND email !~ '^[[:space:]]|[[:space:]]$');
    ALTER TABLE products
      DROP CONSTRAINT products_used_condition_notes_check,
      ADD CONSTRAINT products_used_condition_notes_check
        CHECK (condition <> 'used' OR (condition_notes IS NOT NULL AND condition_notes ~ '[^[:space:]]'));
    ALTER TABLE products
      ADD CONSTRAINT products_image_check
        CHECK (image_url ~ '[^[:space:]]');
    ALTER TABLE product_compatibilities
      DROP CONSTRAINT product_compatibilities_year_range_check,
      ADD CONSTRAINT product_compatibilities_year_range_check
        CHECK (year_from >= 1900);
    ALTER TABLE order_items
      ADD CONSTRAINT order_items_seller_order_product_unique
        UNIQUE (seller_order_id, product_id);
    ALTER TABLE products
      DROP CONSTRAINT products_price_positive_check,
      ADD CONSTRAINT products_price_positive_finite_check
        CHECK (price > 0 AND price < 'Infinity'::numeric);
    ALTER TABLE orders
      DROP CONSTRAINT orders_total_amount_non_negative_check,
      ADD CONSTRAINT orders_total_amount_positive_finite_check
        CHECK (total_amount > 0 AND total_amount < 'Infinity'::numeric);
    ALTER TABLE seller_orders
      DROP CONSTRAINT seller_orders_subtotal_non_negative_check,
      ADD CONSTRAINT seller_orders_subtotal_positive_finite_check
        CHECK (subtotal > 0 AND subtotal < 'Infinity'::numeric);
    ALTER TABLE order_items
      DROP CONSTRAINT order_items_unit_price_positive_check,
      ADD CONSTRAINT order_items_unit_price_positive_finite_check
        CHECK (unit_price > 0 AND unit_price < 'Infinity'::numeric);
    ALTER TABLE seller_profiles
      DROP CONSTRAINT seller_profiles_user_id_foreign,
      ADD CONSTRAINT seller_profiles_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;
    ALTER TABLE seller_orders
      DROP CONSTRAINT seller_orders_order_id_foreign,
      ADD CONSTRAINT seller_orders_order_id_foreign
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT;
    ALTER TABLE order_items
      DROP CONSTRAINT order_items_seller_order_id_foreign,
      ADD CONSTRAINT order_items_seller_order_id_foreign
        FOREIGN KEY (seller_order_id) REFERENCES seller_orders(id) ON DELETE RESTRICT;
    DROP INDEX seller_orders_seller_id_index;
    CREATE INDEX seller_orders_seller_status_index ON seller_orders (seller_id, status);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE users
      DROP CONSTRAINT users_email_normalized_check;
    ALTER TABLE products
      DROP CONSTRAINT products_used_condition_notes_check,
      ADD CONSTRAINT products_used_condition_notes_check
        CHECK (condition = 'new' OR (condition_notes IS NOT NULL AND length(trim(condition_notes)) > 0));
    ALTER TABLE products
      DROP CONSTRAINT products_image_check;
    ALTER TABLE product_compatibilities
      DROP CONSTRAINT product_compatibilities_year_range_check,
      ADD CONSTRAINT product_compatibilities_year_range_check
        CHECK (year_from BETWEEN 1900 AND 2100 AND year_to BETWEEN 1900 AND 2100);
    ALTER TABLE order_items
      DROP CONSTRAINT order_items_seller_order_product_unique;
    ALTER TABLE products
      DROP CONSTRAINT products_price_positive_finite_check,
      ADD CONSTRAINT products_price_positive_check
        CHECK (price > 0);
    ALTER TABLE orders
      DROP CONSTRAINT orders_total_amount_positive_finite_check,
      ADD CONSTRAINT orders_total_amount_non_negative_check
        CHECK (total_amount >= 0);
    ALTER TABLE seller_orders
      DROP CONSTRAINT seller_orders_subtotal_positive_finite_check,
      ADD CONSTRAINT seller_orders_subtotal_non_negative_check
        CHECK (subtotal >= 0);
    ALTER TABLE order_items
      DROP CONSTRAINT order_items_unit_price_positive_finite_check,
      ADD CONSTRAINT order_items_unit_price_positive_check
        CHECK (unit_price > 0);
    ALTER TABLE seller_profiles
      DROP CONSTRAINT seller_profiles_user_id_foreign,
      ADD CONSTRAINT seller_profiles_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    ALTER TABLE seller_orders
      DROP CONSTRAINT seller_orders_order_id_foreign,
      ADD CONSTRAINT seller_orders_order_id_foreign
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
    ALTER TABLE order_items
      DROP CONSTRAINT order_items_seller_order_id_foreign,
      ADD CONSTRAINT order_items_seller_order_id_foreign
        FOREIGN KEY (seller_order_id) REFERENCES seller_orders(id) ON DELETE CASCADE;
    DROP INDEX seller_orders_seller_status_index;
    CREATE INDEX seller_orders_seller_id_index ON seller_orders (seller_id);
  `);
}
