import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Knex } from "knex";
import sharp from "sharp";
import db from "../config/database.js";
import { uploadDirectory } from "../config/uploads.js";
import { AppError } from "../errors/AppError.js";
import type {
  ProductFilters,
  ProductInput,
  PublicProductFilters,
} from "../validators/products.validator.js";
import { listPage } from "./pagination.service.js";

function productSummary(connection: Knex, sellerId: number) {
  return connection("products as p")
    .join("categories as c", "c.id", "p.category_id")
    .join("seller_profiles as s", "s.id", "p.seller_id")
    .where("p.seller_id", sellerId)
    .select(
      "p.id",
      "p.name",
      "p.part_number",
      "p.price",
      "p.stock",
      "p.image_url",
      connection.raw("upper(p.condition) as condition, upper(p.status) as status"),
      connection.raw("json_build_object('id', c.id, 'name', c.name) as category"),
      connection.raw("json_build_object('id', s.id, 'store_name', s.store_name, 'location', s.location) as seller"),
    );
}

function publicProductSummary(connection: Knex) {
  return connection("products as p")
    .join("categories as c", "c.id", "p.category_id")
    .join("seller_profiles as s", "s.id", "p.seller_id")
    .join("users as u", "u.id", "s.user_id")
    .where({
      "p.status": "active",
      "u.status": "active",
      "u.role": "seller",
      "s.approval_status": "approved",
      "c.is_active": true,
    })
    .select(
      "p.id",
      "p.name",
      "p.part_number",
      "p.price",
      "p.stock",
      "p.image_url",
      connection.raw("upper(p.condition) as condition"),
      connection.raw("'ACTIVE' as status"),
      connection.raw("json_build_object('id', c.id, 'name', c.name) as category"),
      connection.raw("json_build_object('id', s.id, 'store_name', s.store_name, 'location', s.location) as seller"),
    );
}

export async function listPublicProducts({
  search,
  category_id: categoryId,
  condition,
  min_price: minPrice,
  max_price: maxPrice,
  in_stock: inStock,
  make_id: makeId,
  model_id: modelId,
  year,
  sort,
  page,
  limit,
}: PublicProductFilters) {
  const query = publicProductSummary(db);

  if (search) {
    const pattern = `%${search}%`;
    query.where(builder => builder
      .whereILike("p.name", pattern)
      .orWhereILike("p.part_number", pattern));
  }
  if (categoryId) {
    query.where("p.category_id", categoryId);
  }
  if (condition) {
    query.where("p.condition", condition.toLowerCase());
  }
  if (minPrice) {
    query.where("p.price", ">=", minPrice);
  }
  if (maxPrice) {
    query.where("p.price", "<=", maxPrice);
  }
  if (inStock === true) {
    query.where("p.stock", ">", 0);
  }
  if (inStock === false) {
    query.where("p.stock", "=", 0);
  }

  if (makeId || modelId || year) {
    if (makeId && modelId) {
      const model = await db("car_models")
        .join("car_makes as b", "b.id", "car_models.make_id")
        .where({
          "car_models.id": modelId,
          "car_models.make_id": makeId,
          "car_models.is_active": true,
          "b.is_active": true,
        })
        .first("car_models.id");
      if (!model) {
        throw new AppError(400, "Model does not belong to make");
      }
    }

    query.whereExists(db("product_compatibilities as f")
      .join("car_models as m", "m.id", "f.car_model_id")
      .join("car_makes as b", "b.id", "m.make_id")
      .whereRaw("f.product_id = p.id")
      .where({ "m.is_active": true, "b.is_active": true })
      .modify(builder => {
        if (makeId) builder.where("m.make_id", makeId);
        if (modelId) builder.where("f.car_model_id", modelId);
        if (year) builder.where("f.year_from", "<=", year).where("f.year_to", ">=", year);
      }));
  }

  if (sort === "price_asc") {
    query.orderBy("p.price", "asc").orderBy("p.id", "asc");
  } else if (sort === "price_desc") {
    query.orderBy("p.price", "desc").orderBy("p.id", "desc");
  } else {
    query.orderBy("p.id", "desc");
  }

  return listPage(query, page, limit);
}

export async function getPublicProduct(productId: number) {
  const product = await publicProductSummary(db)
    .where("p.id", productId)
    .first(
      "p.description",
      "p.condition_notes",
      "p.created_at",
      "p.updated_at",
    );
  if (!product) {
    throw new AppError(404, "Product not found");
  }

  const compatibilities = await db("product_compatibilities as f")
    .join("car_models as m", "m.id", "f.car_model_id")
    .join("car_makes as b", "b.id", "m.make_id")
    .where({
      "f.product_id": productId,
      "m.is_active": true,
      "b.is_active": true,
    })
    .select(
      "f.id",
      "f.car_model_id",
      "m.name as car_model",
      "b.name as car_make",
      "f.year_from",
      "f.year_to",
    )
    .orderBy("f.id");

  return { ...product, compatibilities };
}

export async function listSellerProducts(
  sellerId: number,
  { search, category_id: categoryId, condition, status, page, limit }: ProductFilters,
) {
  const query = productSummary(db, sellerId).orderBy("p.id", "desc");

  if (search) {
    const pattern = `%${search}%`;
    query.where(builder => builder.whereILike("p.name", pattern).orWhereILike("p.part_number", pattern));
  }
  if (categoryId) {
    query.where("p.category_id", categoryId);
  }
  if (condition) {
    query.where("p.condition", condition.toLowerCase());
  }
  if (status) {
    query.where("p.status", status.toLowerCase());
  }

  return listPage(query, page, limit);
}

export async function getProduct(sellerId: number, productId: number, connection = db) {
  const product = await productSummary(connection, sellerId)
    .where("p.id", productId)
    .first("p.description", "p.condition_notes", "p.created_at", "p.updated_at");
  if (!product) {
    throw new AppError(404, "Product not found");
  }

  const compatibilities = await connection("product_compatibilities as f")
    .join("car_models as m", "m.id", "f.car_model_id")
    .join("car_makes as b", "b.id", "m.make_id")
    .where("f.product_id", productId)
    .select(
      "f.id",
      "f.car_model_id",
      "m.name as car_model",
      "b.name as car_make",
      "f.year_from",
      "f.year_to",
    )
    .orderBy("f.id");

  return { ...product, compatibilities };
}

async function prepareImage(originalImage: Buffer) {
  try {
    const image = sharp(originalImage, { limitInputPixels: 32_000_000 });
    const { format } = await image.metadata();
    const supportedFormats = ["png", "jpeg", "webp"];
    if (!format || !supportedFormats.includes(format)) {
      throw new Error("Unsupported image format");
    }
    return await image.rotate().webp().toBuffer();
  } catch {
    throw new AppError(400, "Upload a valid JPEG, PNG or WebP photograph");
  }
}

export async function createProduct(sellerId: number, input: ProductInput, buffer: Buffer) {
  const image = await prepareImage(buffer);
  const filename = `${randomUUID()}.webp`;
  const filePath = resolve(uploadDirectory, filename);
  const { compatibilities, condition, ...values } = input;
  await mkdir(uploadDirectory, { recursive: true });

  try {
    return await db.transaction(async transaction => {
      // Lock these records so their status stays valid until the listing is saved.
      const seller = await transaction("seller_profiles as s")
        .join("users as u", "s.user_id", "u.id")
        .where({
          "s.id": sellerId,
          "s.approval_status": "approved",
          "u.status": "active",
          "u.role": "seller",
        })
        .forShare()
        .first("s.id");
      if (!seller) {
        throw new AppError(403, "Approved seller required");
      }

      const category = await transaction("categories")
        .where({ id: values.category_id, is_active: true })
        .forShare()
        .first("id");
      if (!category) {
        throw new AppError(400, "Active category required");
      }

      const modelIds = new Set(compatibilities.map(vehicle => vehicle.car_model_id));
      const models = await transaction("car_models as m")
        .join("car_makes as b", "b.id", "m.make_id")
        .whereIn("m.id", [...modelIds])
        .where({ "m.is_active": true, "b.is_active": true })
        .forShare()
        .select("m.id");
      if (models.length !== modelIds.size) {
        throw new AppError(400, "Active models and manufacturers required");
      }

      const [{ id: productId }] = await transaction("products")
        .insert({
          ...values,
          condition: condition.toLowerCase(),
          seller_id: seller.id,
          image_url: `/uploads/${filename}`,
        })
        .returning("id");

      if (compatibilities.length > 0) {
        const vehicleRows = compatibilities.map(vehicle => ({ ...vehicle, product_id: productId }));
        await transaction("product_compatibilities").insert(vehicleRows);
      }

      await writeFile(filePath, image, { flag: "wx" });
      return getProduct(seller.id, productId, transaction);
    });
  } catch (error) {
    await rm(filePath, { force: true });
    throw error;
  }
}
