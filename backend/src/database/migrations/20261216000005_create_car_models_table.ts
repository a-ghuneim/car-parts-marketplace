import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("car_models", (table) => {
    table.increments("id").primary();
    table
      .integer("make_id")
      .notNullable()
      .references("id")
      .inTable("car_makes")
      .onDelete("RESTRICT");
    table.string("name", 100).notNullable();
    table.boolean("is_active").notNullable().defaultTo(true);
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());

    // A model name is unique within its make; this index also serves make_id lookups.
    table.unique(["make_id", "name"], { indexName: "car_models_make_id_name_unique" });
  });

  await knex.raw(`
    CREATE TRIGGER car_models_set_updated_at
    BEFORE UPDATE ON car_models
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("car_models");
}
