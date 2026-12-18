import { Router } from "express";
import { z } from "zod";
import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import { listPage } from "../services/list.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema, paginationSchema } from "../validators/common.validator.js";
const router = Router();
function applications(){
  return db("seller_profiles as s").join("users as u","u.id","s.user_id").select("s.id","s.user_id","s.store_name","s.phone","s.location","s.description",
    db.raw("upper(s.approval_status) as approval_status"),
    db.raw("json_build_object('id',u.id,'name',u.name,'email',u.email,'phone',u.phone,'role',upper(u.role),'status',upper(u.status)) as \"user\""));
}
const list = paginationSchema.extend({ search:z.string().max(255).optional(),approval_status:z.enum(["PENDING","APPROVED","REJECTED"]).optional() });
router.get("/",validateQuery(list),async (_req,res)=>{
  const {page,limit,search,approval_status}=res.locals.query;
  const q=applications().orderBy("s.id");
  if(approval_status) q.where("s.approval_status",approval_status.toLowerCase());
  if(search) q.where(b=>b.whereILike("s.store_name","%"+search+"%").orWhereILike("u.name","%"+search+"%").orWhereILike("u.email","%"+search+"%"));
  res.json(await listPage(q,page,limit));
});
router.patch("/:id/approval",validateParams(idParamSchema),validateBody(z.strictObject({approval_status:z.enum(["APPROVED","REJECTED"])})),async (_req,res)=>{
  const id=res.locals.params.id;
  const data=await db.transaction(async trx=>{
    const application=await applications().transacting(trx).where("s.id",id).forUpdate().first();
    if(!application) throw new AppError(404,"Seller application not found");
    if(application.user.status!=="ACTIVE" && res.locals.body.approval_status==="APPROVED") throw new AppError(409,"Seller account is suspended");
    await trx("seller_profiles").where({id}).update({approval_status:res.locals.body.approval_status.toLowerCase()});
    return {...application,approval_status:res.locals.body.approval_status};
  });
  res.json({success:true,data});
});
export default router;
