import { Router } from "express";
import { z } from "zod";
import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import { listPage } from "../services/list.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema, paginationSchema } from "../validators/common.validator.js";
const router = Router();
const status = z.enum(["ACTIVE","SUSPENDED"]);
const list = paginationSchema.extend({ search: z.string().max(255).optional(), status: status.optional(),
  role: z.enum(["SELLER","ADMIN","CUSTOMER"]).optional() });
const fields = ["id","name","phone","email","role","status"];
router.get("/",validateQuery(list),async (_req,res)=>{
  const { search, role, status, page, limit } = res.locals.query;
  const q = db("users").select(fields).orderBy("id");
  if(search) q.where(b=>b.whereILike("name","%"+search+"%").orWhereILike("email","%"+search+"%"));
  if(role) q.where("role",role.toLowerCase());
  if(status) q.where("status",status.toLowerCase());
  const result = await listPage(q,page,limit);
  res.json({...result,data:result.data.map((user: {role:string;status:string})=>({...user,role:user.role.toUpperCase(),status:user.status.toUpperCase()}))});
});
router.patch("/:id/status",validateParams(idParamSchema),validateBody(z.strictObject({status})),async (_req,res)=>{
  const [user] = await db("users").where({id:res.locals.params.id}).whereIn("role",["seller","customer"])
    .update({status:res.locals.body.status.toLowerCase()}).returning(fields);
  if(!user) throw new AppError(404,"Account unavailable for status changes");
  res.json({success:true,data:{...user,role:user.role.toUpperCase(),status:user.status.toUpperCase()}});
});
export default router;
