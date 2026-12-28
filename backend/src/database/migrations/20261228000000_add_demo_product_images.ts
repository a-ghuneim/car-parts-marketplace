import type { Knex } from "knex";

const placeholderImage = "/favicon.svg";
const demoPartNumbers = Array.from({ length: 21 }, (_, index) => `DEMO-${1001 + index}`);
const demoImagePath = "'/uploads/demo-products/' || lower(part_number) || '.webp'";

function demoListings(db: Knex) {
  const demoSellers = db("seller_profiles as seller")
    .join("users as account", "account.id", "seller.user_id")
    .whereIn("account.email", [
      "seller1@marketplace.test",
      "seller2@marketplace.test",
      "seller3@marketplace.test",
    ])
    .select("seller.id");

  return db("products")
    .whereIn("seller_id", demoSellers)
    .whereIn("part_number", demoPartNumbers);
}

export async function up(db: Knex): Promise<void> {
  await demoListings(db)
    .where("image_url", placeholderImage)
    .update({ image_url: db.raw(demoImagePath) });
}

export async function down(db: Knex): Promise<void> {
  await demoListings(db)
    .where("image_url", db.raw(demoImagePath))
    .update({ image_url: placeholderImage });
}
