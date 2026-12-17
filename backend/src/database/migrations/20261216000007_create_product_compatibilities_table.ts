import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("product_compatibilities", (table) => {
    table.increments("id").primary();
    table
      .integer("product_id")
      .notNullable()
      .references("id")
      .inTable("products")
      .onDelete("CASCADE");
    table
      .integer("car_model_id")
      .notNullable()
      .references("id")
      .inTable("car_models")
      .onDelete("RESTRICT");
    table.smallint("year_from").notNullable();
    table.smallint("year_to").notNullable();
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());

    // Leading product_id column also serves lookups by product.
    table.unique(["product_id", "car_model_id", "year_from", "year_to"], {
      indexName: "product_compatibilities_unique",
    });
    // Supports "find parts for model X, year Y" filtering.
    table.index(
      ["car_model_id", "year_from", "year_to"],
      "product_compatibilities_model_years_index",
    );

    table.check(
      "year_from BETWEEN 1900 AND 2100 AND year_to BETWEEN 1900 AND 2100",
      [],
      "product_compatibilities_year_range_check",
    );
    table.check("year_to >= year_from", [], "product_compatibilities_year_order_check");
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("product_compatibilities");
}
