import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import type { CreateModelInput, ModelFilters, UpdateModelInput } from "../validators/models.validator.js";
import { listPage } from "./pagination.service.js";

const modelFields = ["id", "make_id", "name", "is_active"];

export async function listActiveModels(makeId: number) {
  const make = await db("car_makes").where({ id: makeId, is_active: true }).first("id");
  if (!make) {
    throw new AppError(404, "Manufacturer not found");
  }

  return db("car_models")
    .where({ make_id: makeId, is_active: true })
    .select(modelFields)
    .orderBy("name");
}

export async function listCarModels({ make_id: makeId, search, is_active: activeFilter, page, limit }: ModelFilters) {
  const query = db("car_models").select(modelFields).orderBy("name").orderBy("id");

  if (makeId) {
    query.where({ make_id: makeId });
  }
  if (search) {
    query.whereILike("name", `%${search}%`);
  }
  if (activeFilter) {
    query.where("is_active", activeFilter === "true");
  }

  return listPage(query, page, limit);
}

export async function createCarModel(input: CreateModelInput) {
  return db.transaction(async transaction => {
    const make = await transaction("car_makes")
      .where({ id: input.make_id, is_active: true })
      .forShare()
      .first("id");
    if (!make) {
      throw new AppError(400, "Active manufacturer required");
    }

    const [model] = await transaction("car_models").insert(input).returning(modelFields);
    return model;
  });
}

export async function updateCarModel(id: number, input: UpdateModelInput) {
  return db.transaction(async transaction => {
    const model = await transaction("car_models").where({ id }).forUpdate().first();
    if (!model) {
      throw new AppError(404, "Model not found");
    }

    if (input.is_active) {
      const make = await transaction("car_makes")
        .where({ id: model.make_id, is_active: true })
        .forShare()
        .first("id");
      if (!make) {
        throw new AppError(409, "Active manufacturer required");
      }
    }

    const [updatedModel] = await transaction("car_models").where({ id }).update(input).returning(modelFields);
    return updatedModel;
  });
}
