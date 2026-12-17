import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("order_items", (table) => {
    table.increments("id").primary();
    table
      .integer("seller_order_id")
      .notNullable()
      .references("id")
      .inTable("seller_orders")
      .onDelete("CASCADE");
    // RESTRICT: products that appear in orders must be archived, not deleted.
    table
      .integer("product_id")
      .notNullable()
      .references("id")
      .inTable("products")
      .onDelete("RESTRICT");
    // Snapshot of the product at purchase time so order history never changes.
    table.string("product_name", 200).notNullable();
    table.string("product_condition", 10).notNullable();
    table.integer("quantity").notNullable();
    table.decimal("unit_price", 10, 2).notNullable();
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.index(["seller_order_id"], "order_items_seller_order_id_index");
    table.index(["product_id"], "order_items_product_id_index");

    table.check("product_condition IN ('new', 'used')", [], "order_items_product_condition_check");
    table.check("quantity > 0", [], "order_items_quantity_positive_check");
    table.check("unit_price > 0", [], "order_items_unit_price_positive_check");
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("order_items");
}
