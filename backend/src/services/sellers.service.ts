import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import type {
  SellerFilters,
  StoreProfileInput,
  UpdateApprovalInput,
  UpdateStoreProfileInput,
} from "../validators/sellers.validator.js";
import { listPage } from "./pagination.service.js";
import { getSession } from "./users.service.js";

export async function getStoreProfile(userId: number) {
  const { seller_profile } = await getSession(userId);
  if (!seller_profile) throw new AppError(404, "Store profile not found");
  return seller_profile;
}

export async function createStoreProfile(userId: number, input: StoreProfileInput) {
  await db("seller_profiles").insert({ ...input, user_id: userId, approval_status: "pending" });
  return (await getSession(userId)).seller_profile;
}

export async function updateStoreProfile(userId: number, input: UpdateStoreProfileInput) {
  const count = await db("seller_profiles").where({ user_id: userId }).update(input);
  if (!count) throw new AppError(404, "Store profile not found");
  return (await getSession(userId)).seller_profile;
}

function sellerApplications() {
  return db("seller_profiles as s")
    .join("users as u", "u.id", "s.user_id")
    .select(
      "s.id",
      "s.user_id",
      "s.store_name",
      "s.phone",
      "s.location",
      "s.description",
      db.raw("upper(s.approval_status) as approval_status"),
      db.raw(`json_build_object(
        'id', u.id,
        'name', u.name,
        'email', u.email,
        'phone', u.phone,
        'role', upper(u.role),
        'status', upper(u.status)
      ) as "user"`),
    );
}

export async function listSellers({ page, limit, search, approval_status: status }: SellerFilters) {
  const query = sellerApplications().orderBy("s.id");
  if (status) {
    query.where("s.approval_status", status.toLowerCase());
  }
  if (search) {
    const pattern = `%${search}%`;
    query.where(builder => builder
      .whereILike("s.store_name", pattern)
      .orWhereILike("u.name", pattern)
      .orWhereILike("u.email", pattern));
  }

  return listPage(query, page, limit);
}

export async function setSellerApproval(id: number, { approval_status: nextStatus }: UpdateApprovalInput) {
  return db.transaction(async transaction => {
    const application = await sellerApplications()
      .transacting(transaction)
      .where("s.id", id)
      .forUpdate()
      .first();
    if (!application) {
      throw new AppError(404, "Seller application not found");
    }
    if (application.user.status !== "ACTIVE" && nextStatus === "APPROVED") {
      throw new AppError(409, "Seller account is suspended");
    }

    await transaction("seller_profiles").where({ id }).update({ approval_status: nextStatus.toLowerCase() });
    return { ...application, approval_status: nextStatus };
  });
}
