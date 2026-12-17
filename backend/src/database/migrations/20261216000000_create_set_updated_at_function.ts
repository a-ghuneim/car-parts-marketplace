import type { Knex } from "knex";

// Shared trigger function that keeps `updated_at` current on every UPDATE.
// Tables opt in by creating a BEFORE UPDATE trigger that calls it.
export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    CREATE OR REPLACE FUNCTION set_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw("DROP FUNCTION IF EXISTS set_updated_at()");
}
