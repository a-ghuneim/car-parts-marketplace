import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import type {
  CreateReferenceInput,
  ReferenceFilters,
  ReferenceTable,
  UpdateReferenceInput,
} from "../validators/reference.validator.js";
import { listPage } from "./pagination.service.js";

const fields = {
  categories: ["id", "name", "is_active", "description"],
  car_makes: ["id", "name", "is_active"],
};

export async function listActiveReferences(table: ReferenceTable) {
  return db(table).select(fields[table]).where({ is_active: true }).orderBy("name");
}

export async function listReferences(table: ReferenceTable, { search, is_active: activeFilter, page, limit }: ReferenceFilters) {
  const query = db(table).select(fields[table]).orderBy("name").orderBy("id");

  if (search) {
    query.whereILike("name", `%${search}%`);
  }
  if (activeFilter) {
    query.where("is_active", activeFilter === "true");
  }

  return listPage(query, page, limit);
}

export async function createReference(table: ReferenceTable, input: CreateReferenceInput) {
  const [record] = await db(table).insert(input).returning(fields[table]);
  return record;
}

export async function updateReference(table: ReferenceTable, id: number, input: UpdateReferenceInput) {
  const [record] = await db(table).where({ id }).update(input).returning(fields[table]);
  if (!record) throw new AppError(404, "Record not found");
  return record;
}
