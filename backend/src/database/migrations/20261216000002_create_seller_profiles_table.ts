import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("seller_profiles", (table) => {
    table.increments("id").primary();
    // One seller profile per user (1:1).
    table
      .integer("user_id")
      .notNullable()
      .unique()
      .references("id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("store_name", 150).notNullable();
    table.string("phone", 20).notNullable();
    table.string("location", 255).notNullable();
    table.text("description").nullable();
    table.string("approval_status", 20).notNullable().defaultTo("pending");
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.check(
      "approval_status IN ('pending', 'approved', 'rejected')",
      [],
      "seller_profiles_approval_status_check",
    );
  });

  await knex.raw(`
    CREATE TRIGGER seller_profiles_set_updated_at
    BEFORE UPDATE ON seller_profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("seller_profiles");
}
