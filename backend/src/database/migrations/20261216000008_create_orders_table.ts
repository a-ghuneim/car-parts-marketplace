import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("orders", (table) => {
    table.increments("id").primary();
    table
      .integer("customer_id")
      .notNullable()
      .references("id")
      .inTable("users")
      .onDelete("RESTRICT");
    table.string("recipient_name", 100).notNullable();
    table.string("recipient_phone", 20).notNullable();
    table.text("shipping_address").notNullable();
    table.decimal("total_amount", 12, 2).notNullable();
    table.string("payment_method", 20).notNullable().defaultTo("cash_on_delivery");
    table.text("notes").nullable();
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.index(["customer_id"], "orders_customer_id_index");

    table.check("total_amount >= 0", [], "orders_total_amount_non_negative_check");
    // Cash on delivery is the only supported payment method.
    table.check("payment_method IN ('cash_on_delivery')", [], "orders_payment_method_check");
  });

  await knex.raw(`
    CREATE TRIGGER orders_set_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("orders");
}
