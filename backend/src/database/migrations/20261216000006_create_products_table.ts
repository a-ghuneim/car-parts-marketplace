import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("products", (table) => {
    table.increments("id").primary();
    table
      .integer("seller_id")
      .notNullable()
      .references("id")
      .inTable("seller_profiles")
      .onDelete("RESTRICT");
    table
      .integer("category_id")
      .notNullable()
      .references("id")
      .inTable("categories")
      .onDelete("RESTRICT");
    table.string("name", 200).notNullable();
    table.text("description").notNullable();
    table.string("part_number", 100).nullable();
    table.string("condition", 10).notNullable();
    table.text("condition_notes").nullable();
    table.decimal("price", 10, 2).notNullable();
    table.integer("stock").notNullable().defaultTo(0);
    table.text("image_url").notNullable();
    table.string("status", 20).notNullable().defaultTo("active");
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.index(["seller_id"], "products_seller_id_index");
    table.index(["category_id"], "products_category_id_index");
    table.index(["part_number"], "products_part_number_index");
    table.index(["condition"], "products_condition_index");
    table.index(["price"], "products_price_index");
    table.index(["status"], "products_status_index");

    table.check("condition IN ('new', 'used')", [], "products_condition_check");
    // Second-hand products require condition notes.
    table.check(
      "condition = 'new' OR (condition_notes IS NOT NULL AND length(trim(condition_notes)) > 0)",
      [],
      "products_used_condition_notes_check",
    );
    table.check("price > 0", [], "products_price_positive_check");
    table.check("stock >= 0", [], "products_stock_non_negative_check");
    table.check("status IN ('active', 'archived', 'removed')", [], "products_status_check");
  });

  await knex.raw(`
    CREATE TRIGGER products_set_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("products");
}
