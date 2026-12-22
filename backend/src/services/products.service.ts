import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Knex } from "knex";
import sharp from "sharp";
import db from "../config/database.js";
import { uploadDirectory } from "../config/uploads.js";
import { AppError } from "../errors/AppError.js";
import type { ProductFilters, ProductInput } from "../validators/products.validator.js";
import { listPage } from "./list.service.js";

function productSummary(connection: Knex, sellerId: number) {
  return connection("products as p")
    .join("categories as c", "c.id", "p.category_id")
    .join("seller_profiles as s", "s.id", "p.seller_id")
    .where("p.seller_id", sellerId)
    .select(
      "p.id", "p.name", "p.part_number", "p.price", "p.stock", "p.image_url",
      connection.raw("upper(p.condition) as condition, upper(p.status) as status"),
      connection.raw("json_build_object('id',c.id,'name',c.name) as category"),
      connection.raw("json_build_object('id',s.id,'store_name',s.store_name,'location',s.location) as seller"),
    );
}

export async function listSellerProducts(
  sellerId: number,
  { search, category_id, condition, status, page, limit }: ProductFilters,
) {
  const query = productSummary(db, sellerId).orderBy("p.id", "desc");
  if (search) {
    const pattern = `%${search}%`;
    query.where(builder => builder.whereILike("p.name", pattern).orWhereILike("p.part_number", pattern));
  }
  if (category_id) query.where("p.category_id", category_id);
  if (condition) query.where("p.condition", condition.toLowerCase());
  if (status) query.where("p.status", status.toLowerCase());
  return listPage(query, page, limit);
}

export async function getProduct(sellerId: number, id: number, connection = db) {
  const product = await productSummary(connection, sellerId)
    .where("p.id", id)
    .first("p.description", "p.condition_notes", "p.created_at", "p.updated_at");
  if (!product) throw new AppError(404, "Product not found");

  const compatibilities = await connection("product_compatibilities as f")
    .join("car_models as m", "m.id", "f.car_model_id")
    .join("car_makes as b", "b.id", "m.make_id")
    .where("f.product_id", id)
    .select("f.id", "f.car_model_id", "m.name as car_model", "b.name as car_make", "f.year_from", "f.year_to")
    .orderBy("f.id");
  return { ...product, compatibilities };
}

async function prepareImage(buffer: Buffer) {
  try {
    const photo = sharp(buffer, { limitInputPixels: 32000000 });
    if (!["png", "jpeg", "webp"].includes((await photo.metadata()).format ?? "")) throw new Error();
    return await photo.rotate().webp().toBuffer();
  } catch {
    throw new AppError(400, "Upload a valid JPEG, PNG or WebP photograph");
  }
}

export async function createProduct(sellerId: number, input: ProductInput, buffer: Buffer) {
  const image = await prepareImage(buffer);
  const filename = `${randomUUID()}.webp`;
  const file = resolve(uploadDirectory, filename);
  const { compatibilities, condition, ...values } = input;
  await mkdir(uploadDirectory, { recursive: true });

  try {
    return await db.transaction(async trx => {
      const seller = await trx("seller_profiles as s")
        .join("users as u", "s.user_id", "u.id")
        .where({ "s.id": sellerId, "s.approval_status": "approved", "u.status": "active", "u.role": "seller" })
        .forShare()
        .first("s.id");
      if (!seller) throw new AppError(403, "Approved seller required");

      const category = await trx("categories").where({ id: values.category_id, is_active: true }).forShare().first("id");
      if (!category) throw new AppError(400, "Active category required");

      const modelIds = [...new Set(compatibilities.map(fit => fit.car_model_id))];
      const models = await trx("car_models as m")
        .join("car_makes as b", "b.id", "m.make_id")
        .whereIn("m.id", modelIds)
        .where({ "m.is_active": true, "b.is_active": true })
        .forShare()
        .select("m.id");
      if (models.length !== modelIds.length) throw new AppError(400, "Active models and manufacturers required");

      const [{ id }] = await trx("products").insert({
        ...values,
        condition: condition.toLowerCase(),
        seller_id: seller.id,
        image_url: `/uploads/${filename}`,
      }).returning("id");

      if (compatibilities.length) {
        await trx("product_compatibilities").insert(compatibilities.map(fit => ({ ...fit, product_id: id })));
      }
      await writeFile(file, image, { flag: "wx" });
      return getProduct(seller.id, id, trx);
    });
  } catch (error) {
    await rm(file, { force: true });
    throw error;
  }
}
