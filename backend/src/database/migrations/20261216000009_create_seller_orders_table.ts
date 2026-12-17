import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("seller_orders", (table) => {
    table.increments("id").primary();
    table
      .integer("order_id")
      .notNullable()
      .references("id")
      .inTable("orders")
      .onDelete("CASCADE");
    table
      .integer("seller_id")
      .notNullable()
      .references("id")
      .inTable("seller_profiles")
      .onDelete("RESTRICT");
    table.decimal("subtotal", 12, 2).notNullable();
    table.string("status", 20).notNullable().defaultTo("pending");
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());

    // One seller sub-order per seller per order; also serves order_id lookups.
    table.unique(["order_id", "seller_id"], { indexName: "seller_orders_order_id_seller_id_unique" });
    table.index(["seller_id"], "seller_orders_seller_id_index");
    table.index(["status"], "seller_orders_status_index");

    table.check("subtotal >= 0", [], "seller_orders_subtotal_non_negative_check");
    table.check(
      "status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')",
      [],
      "seller_orders_status_check",
    );
  });

  await knex.raw(`
    CREATE TRIGGER seller_orders_set_updated_at
    BEFORE UPDATE ON seller_orders
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("seller_orders");
}
