import type { Knex } from "knex";

const date = "2026-12-01T09:00:00Z";
const timestamps = { created_at: date, updated_at: date };
// Precomputed Argon2id hash for the public, local-only demo password.
const password_hash = "$argon2id$v=19$m=65536,t=3,p=4$w46b217NX42RRAEPeVvGAg$6rWFduClMxtsOL0UPVrRUiRYLKbJUyyIF4A2VlP2EGk";
const stores = ["Hamra Motor Supply", "Saida Salvage", "Byblos Auto Electric"];
const cities = ["Beirut", "Saida", "Byblos"];
const categories = ["Brakes", "Suspension", "Filters", "Cooling", "Electrical", "Lighting", "Bodywork", "Wheels"];
const vehicles = [
  ["Toyota", "Corolla", 2014, 2018],
  ["Honda", "Civic", 2016, 2020],
  ["Nissan", "Sunny", 2015, 2019],
] as const;

// Category, listing, retail price in cents, and whether the part is used.

const catalog: [string, string, number, boolean][] = [
  ["Brakes", "Front brake pad set", 4995, false],
  ["Brakes", "Rear brake caliper", 7200, true],
  ["Electrical", "Starter motor", 11950, true],
  ["Filters", "Engine air filter", 1475, false],
  ["Cooling", "Radiator fan assembly", 8500, true],
  ["Lighting", "Right tail lamp", 6450, true],
  ["Suspension", "Front stabilizer link", 2190, false],
  ["Bodywork", "Left mirror housing", 3800, true],
  ["Wheels", "Wheel hub bearing", 5450, false],
  ["Brakes", "Front brake disc", 4800, false],
  ["Bodywork", "Exterior door handle", 2250, true],
  ["Electrical", "Alternator", 13500, true],
  ["Filters", "Cabin pollen filter", 1250, false],
  ["Suspension", "Rear coil spring", 4400, true],
  ["Lighting", "Left headlamp assembly", 11200, true],
  ["Cooling", "Upper radiator hose", 1895, false],
  ["Wheels", "Alloy road wheel", 8800, true],
  ["Electrical", "Window regulator motor", 5900, true],
  ["Filters", "Oil filter", 875, false],
  ["Bodywork", "Front grille insert", 3450, true],
  ["Lighting", "Fog lamp housing", 2995, true],
];
const baskets: [number, number][][] = [
  [[1, 2], [2, 1], [4, 1]],
  [[3, 1], [7, 2]],
  [[4, 2], [13, 1]],
  [[10, 2], [17, 1]],
  [[19, 3], [21, 1]],
];
const money = (cents: number) => (cents / 100).toFixed(2);

export async function seed(db: Knex): Promise<void> {
  if (process.env.NODE_ENV === "production") throw new Error("Demo accounts require a development database.");
  await db.transaction(async trx => {
    const tables = ["order_items", "seller_orders", "orders", "product_compatibilities", "products",
      "car_models", "car_makes", "categories", "seller_profiles", "users"];
    // Only a dedicated demo database may be reset. Lock before testing emptiness.
    const tableList = tables.map(() => "??").join(", ");
    await trx.raw("LOCK TABLE " + tableList + " IN ACCESS EXCLUSIVE MODE", tables);
    const { rows } = await trx.raw("SELECT current_database() AS name");
    if (!rows[0].name.endsWith("_demo")) {
      for (const table of tables) {
        if (await trx(table).first("id")) throw new Error("Use an empty database or a dedicated *_demo database.");
      }
    }
    await trx.raw("TRUNCATE " + tableList + " RESTART IDENTITY", tables);

    const names = ["Maya Karam", "Sami Nader", "Lina Farah", "Karim Daher",
      "Rana Haddad", "Jad Saad", "Nour Abbas", "Tala Eid", "Omar Khalil"];
    const users = await trx("users").insert(names.map((name, i) => {
      const role = i === 0 ? "admin" : i <= stores.length ? "seller" : "customer";
      const alias = role === "admin" ? role : role + (role === "seller" ? i : i - stores.length);
      return { name, role, email: alias + "@marketplace.test", password_hash, ...timestamps };
    })).returning(["id", "name"]);
    const sellers = await trx("seller_profiles").insert(stores.map((store_name, i) => ({
      store_name, user_id: users[i + 1].id, location: cities[i], phone: "000-555-010" + i,
      approval_status: "approved", ...timestamps,
    }))).returning("id");
    const categoryRows = await trx("categories").insert(categories.map(name => ({ name, ...timestamps }))).returning(["name", "id"]);
    const categoryIds = new Map(categoryRows.map(row => [row.name, row.id]));
    const models: number[] = [];
    for (const [make, name] of vehicles) {
      const [parent] = await trx("car_makes").insert({ name: make, ...timestamps }).returning("id");
      const [model] = await trx("car_models").insert({ name, make_id: parent.id, ...timestamps }).returning("id");
      models.push(model.id);
    }

    const products = catalog.map(([category, part, cents, used], i) => {
      const vehicle = vehicles[i % vehicles.length];
      const ordered = baskets.flat().filter(([number]) => number === i + 1)
        .reduce((sum, [, qty]) => sum + qty, 0);
      const partNumber = "DEMO-" + (1001 + i);
      return {
        name: vehicle[1] + " " + part, seller_id: sellers[i % sellers.length].id,
        category_id: categoryIds.get(category), part_number: partNumber,
        condition: used ? "used" : "new", condition_notes: used ? "Inspected take-off with normal cosmetic wear." : null,
        description: part + " for " + vehicle[0] + " " + vehicle[1] + " (" + vehicle[2] + "â€“" + vehicle[3] + ").",
        image_url: `/uploads/demo-products/${partNumber.toLowerCase()}.webp`,
        price: money(cents), stock: (used ? 4 : 24) - ordered, ...timestamps,
      };
    });
    const ids = await trx("products").insert(products).returning("id");
    await trx("product_compatibilities").insert(ids.map(({ id }, i) => {
      const v = i % vehicles.length;
      return { product_id: id, car_model_id: models[v], year_from: vehicles[v][2], year_to: vehicles[v][3], created_at: date };
    }));

    for (const [i, basket] of baskets.entries()) {
      const customer = users[1 + stores.length + i];
      const placed = new Date(Date.UTC(2026, 11, 5 + i, 10));
      const times = { created_at: placed, updated_at: placed };
      const lines = basket.map(([number, quantity]) => ({
        product: products[number - 1], id: ids[number - 1].id, quantity, cents: catalog[number - 1][2] * quantity,
      }));
      const [order] = await trx("orders").insert({
        customer_id: customer.id, recipient_name: customer.name, recipient_phone: "000-555-012" + i,
        shipping_address: (12 + i) + " Cedar Street, " + cities[i % cities.length],
        total_amount: money(lines.reduce((sum, line) => sum + line.cents, 0)), ...times,
      }).returning("id");
      for (const seller_id of new Set(lines.map(line => line.product.seller_id))) {
        const items = lines.filter(line => line.product.seller_id === seller_id);
        const [portion] = await trx("seller_orders").insert({
          order_id: order.id, seller_id, subtotal: money(items.reduce((sum, line) => sum + line.cents, 0)),
          status: ["delivered", "shipped", "confirmed", "pending", "pending"][i], ...times,
        }).returning("id");
        await trx("order_items").insert(items.map(({ product, id, quantity }) => ({
          seller_order_id: portion.id, product_id: id, product_name: product.name,
          product_condition: product.condition, unit_price: product.price, quantity, created_at: placed,
        })));
      }
    }
  });
}
