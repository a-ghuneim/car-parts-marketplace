import type { Knex } from "knex";

export async function listPage(query: Knex.QueryBuilder, page: number, limit: number) {
  // Count all matching rows with a copy of the query before limiting the results.
  const count = await query.clone()
    .clearSelect()
    .clearOrder()
    .count({ total: "*" })
    .first();
  const total = Number(count?.total ?? 0);
  const offset = (page - 1) * limit;
  const data = await query.limit(limit).offset(offset);

  return {
    success: true,
    data,
    meta: { page, limit, total, total_pages: Math.ceil(total / limit) },
  };
}
