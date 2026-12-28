import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Knex } from "knex";
import sharp from "sharp";
import db from "../config/database.js";
import { uploadDirectory } from "../config/uploads.js";
import { AppError } from "../errors/AppError.js";
import type { AdminProductFilters } from "../validators/admin-products.validator.js";
import type {
  ProductFilters,
  ProductInput,
  ProductPatchInput,
  PublicProductFilters,
} from "../validators/products.validator.js";
import { compatibilityKey, validateProductInput } from "../validators/products.validator.js";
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

function adminProductSummary(connection: Knex) {
  return connection("products as p")
    .join("categories as c", "c.id", "p.category_id")
    .join("seller_profiles as s", "s.id", "p.seller_id")
    .join("users as u", "u.id", "s.user_id")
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

export async function listAdminProducts({
  search,
  seller_id: sellerId,
  category_id: categoryId,
  condition,
  status,
  page,
  limit,
}: AdminProductFilters) {
  const query = adminProductSummary(db).orderBy("p.id", "desc");

  if (search) {
    const pattern = `%${search}%`;
    query.where(builder => builder
      .whereILike("p.name", pattern)
      .orWhereILike("p.part_number", pattern)
      .orWhereILike("s.store_name", pattern)
      .orWhereILike("u.name", pattern)
      .orWhereILike("u.email", pattern));
  }
  if (sellerId) {
    query.where("s.id", sellerId);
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

export async function getAdminProduct(productId: number, connection: Knex = db) {
  const product = await adminProductSummary(connection)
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

  const compatibilities = await connection("product_compatibilities as f")
    .join("car_models as m", "m.id", "f.car_model_id")
    .join("car_makes as b", "b.id", "m.make_id")
    .where("f.product_id", productId)
    .select(
      "f.id",
      "f.car_model_id",
      "m.make_id as car_make_id",
      "m.name as car_model",
      "b.name as car_make",
      "f.year_from",
      "f.year_to",
    )
    .orderBy("f.id");

  return { ...product, compatibilities };
}

export async function removeAdminProduct(productId: number) {
  return db.transaction(async transaction => {
    const product = await transaction("products")
      .where({ id: productId })
      .forUpdate()
      .first("id");
    if (!product) {
      throw new AppError(404, "Product not found");
    }

    await transaction("products").where({ id: productId }).update({ status: "removed" });
    return getAdminProduct(productId, transaction);
  });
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
      "m.make_id as car_make_id",
      "m.name as car_model",
      "b.name as car_make",
      "f.year_from",
      "f.year_to",
      connection.raw("(m.is_active AND b.is_active) as is_active"),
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

function createImageUpload(image: Buffer) {
  const filename = `${randomUUID()}.webp`;
  return { image, filename, filePath: resolve(uploadDirectory, filename), imageUrl: `/uploads/${filename}` };
}

async function validateProductReferences(
  transaction: Knex.Transaction,
  sellerId: number,
  input: ProductInput,
  savedCompatibilities: ProductInput["compatibilities"] = [],
) {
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
    .where({ id: input.category_id, is_active: true })
    .forShare()
    .first("id");
  if (!category) {
    throw new AppError(400, "Active category required");
  }

  // A saved row stays valid after an admin archives its vehicle, so the seller can still
  // edit the listing. New or changed rows must use an active model and manufacturer.
  const savedRanges = new Set(savedCompatibilities.map(compatibilityKey));
  const addedVehicles = input.compatibilities.filter(vehicle => !savedRanges.has(compatibilityKey(vehicle)));
  const modelIds = new Set(addedVehicles.map(vehicle => vehicle.car_model_id));
  if (modelIds.size > 0) {
    const models = await transaction("car_models as m")
      .join("car_makes as b", "b.id", "m.make_id")
      .whereIn("m.id", [...modelIds])
      .where({ "m.is_active": true, "b.is_active": true })
      .forShare()
      .select("m.id");
    if (models.length !== modelIds.size) {
      throw new AppError(400, "Active models and manufacturers required", {
        compatibilities: ["Choose an active manufacturer and model for each vehicle"],
      });
    }
  }

  return seller;
}

function generatedImagePath(imageUrl: string) {
  const filename = imageUrl.replace(/^\/uploads\//, "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i.test(filename)) {
    return null;
  }
  return resolve(uploadDirectory, filename);
}

async function removeReplacedImage(imageUrl: string) {
  const oldImagePath = generatedImagePath(imageUrl);
  if (oldImagePath) {
    try {
      await rm(oldImagePath, { force: true });
    } catch (error) {
      console.error("Unable to remove replaced product image", error);
    }
  }
}

export async function createProduct(sellerId: number, input: ProductInput, buffer: Buffer) {
  const upload = createImageUpload(await prepareImage(buffer));
  const { compatibilities, condition, ...values } = input;
  await mkdir(uploadDirectory, { recursive: true });

  try {
    return await db.transaction(async transaction => {
      const seller = await validateProductReferences(transaction, sellerId, input);

      const [{ id: productId }] = await transaction("products")
        .insert({
          ...values,
          condition: condition.toLowerCase(),
          seller_id: seller.id,
          image_url: upload.imageUrl,
        })
        .returning("id");

      if (compatibilities.length > 0) {
        const vehicleRows = compatibilities.map(vehicle => ({ ...vehicle, product_id: productId }));
        await transaction("product_compatibilities").insert(vehicleRows);
      }

      await writeFile(upload.filePath, upload.image, { flag: "wx" });
      return getProduct(seller.id, productId, transaction);
    });
  } catch (error) {
    try {
      await rm(upload.filePath, { force: true });
    } catch (cleanupError) {
      console.error("Unable to clean up failed product image upload", cleanupError);
    }
    throw error;
  }
}

export async function updateProduct(
  sellerId: number,
  productId: number,
  patch: ProductPatchInput,
  buffer?: Buffer,
) {
  if (Object.keys(patch).length === 0 && !buffer) {
    throw new AppError(400, "Provide product changes or a replacement image");
  }

  const { status, ...productPatch } = patch;
  const upload = buffer ? createImageUpload(await prepareImage(buffer)) : null;
  if (upload) {
    await mkdir(uploadDirectory, { recursive: true });
  }

  let replacedImageUrl: string | null = null;
  try {
    const product = await db.transaction(async transaction => {
      const existing = await transaction("products")
        .where({ id: productId, seller_id: sellerId })
        .forUpdate()
        .first();
      if (!existing || existing.status === "removed") {
        throw new AppError(404, "Product not found");
      }

      const savedCompatibilities = await transaction("product_compatibilities")
        .where({ product_id: productId })
        .select("car_model_id", "year_from", "year_to");
      const currentCompatibilities = patch.compatibilities ?? savedCompatibilities;
      const conditionNotes = patch.condition === "NEW" && patch.condition_notes === undefined
      const currentCompatibilities = productPatch.compatibilities === undefined
        ? await transaction("product_compatibilities")
          .where({ product_id: productId })
          .select("car_model_id", "year_from", "year_to")
        : productPatch.compatibilities;
      const conditionNotes = productPatch.condition === "NEW" && productPatch.condition_notes === undefined
        ? null
        : productPatch.condition_notes ?? existing.condition_notes;
      const input = validateProductInput({
        name: productPatch.name ?? existing.name,
        description: productPatch.description ?? existing.description,
        category_id: productPatch.category_id ?? existing.category_id,
        part_number: productPatch.part_number === undefined ? existing.part_number : productPatch.part_number,
        condition: productPatch.condition ?? existing.condition.toUpperCase(),
        condition_notes: conditionNotes,
        price: productPatch.price ?? String(existing.price),
        stock: productPatch.stock ?? existing.stock,
        compatibilities: currentCompatibilities,
      });

      if (input.condition === "USED" && existing.condition !== "used" && !upload) {
        throw new AppError(400, "Upload a photograph when changing a product to USED");
      }
      if (input.condition === "USED" && !upload && !existing.image_url) {
        throw new AppError(400, "Used parts require a photograph");
      }

      const seller = await validateProductReferences(transaction, sellerId, input, savedCompatibilities);
      const { compatibilities, condition, ...values } = input;
      replacedImageUrl = upload ? existing.image_url : null;
      await transaction("products")
        .where({ id: productId, seller_id: seller.id })
        .update({
          ...values,
          condition: condition.toLowerCase(),
          ...(status ? { status: status.toLowerCase() } : {}),
          ...(upload ? { image_url: upload.imageUrl } : {}),
        });

      if (productPatch.compatibilities !== undefined) {
        await transaction("product_compatibilities").where({ product_id: productId }).del();
        if (compatibilities.length > 0) {
          await transaction("product_compatibilities").insert(
            compatibilities.map(vehicle => ({ ...vehicle, product_id: productId })),
          );
        }
      }

      if (upload) {
        await writeFile(upload.filePath, upload.image, { flag: "wx" });
      }
      return getProduct(seller.id, productId, transaction);
    });

    if (replacedImageUrl) {
      await removeReplacedImage(replacedImageUrl);
    }
    return product;
  } catch (error) {
    if (upload) {
      try {
        await rm(upload.filePath, { force: true });
      } catch (cleanupError) {
        console.error("Unable to clean up failed product image upload", cleanupError);
      }
    }
    throw error;
  }
}
