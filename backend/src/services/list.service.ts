import type { Knex } from "knex";

export async function listPage(query: Knex.QueryBuilder, page: number, limit: number) {
  const count = await query.clone().clearSelect().clearOrder().count({ total: "*" }).first();
  const total = Number(count?.total ?? 0);
  const data = await query.limit(limit).offset((page - 1) * limit);
  return { success: true, data, meta: { page, limit, total, total_pages: Math.ceil(total / limit) } };
}
