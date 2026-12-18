import { Router } from "express";
import { z } from "zod";
import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import { validateBody,validateQuery,validateParams } from "../middleware/validate.middleware.js";
import { idParamSchema,databaseIdSchema,paginationSchema } from "../validators/common.validator.js";
import { listPage } from "../services/list.js";
const router=Router(), fields=["id","make_id","name","is_active"];
const name=z.string().trim().min(1).max(100).refine(s=>!s.includes("\0"));
router.get("/car-makes/:id/models",validateParams(idParamSchema),async (_req,res)=>{
 const make_id=res.locals.params.id;
 if(!await db("car_makes").where({id:make_id,is_active:true}).first("id")) throw new AppError(404,"Manufacturer not found");
 res.json({success:true,data:await db("car_models").where({make_id,is_active:true}).select(fields).orderBy("name")});
});
router.get("/admin/car-models",validateQuery(paginationSchema.extend({make_id:idParamSchema.shape.id.optional(),search:z.string().max(100).optional(),is_active:z.enum(["true","false"]).optional()})),async (_req,res)=>{
 const {make_id,search,is_active,page,limit}=res.locals.query;
 const q=db("car_models").select(fields).orderBy("name").orderBy("id");
 if(make_id) q.where({make_id});
 if(search) q.whereILike("name","%"+search+"%");
 if(is_active) q.where("is_active",is_active==="true");
 res.json(await listPage(q,page,limit));
});
router.post("/admin/car-models",validateBody(z.strictObject({name,make_id:databaseIdSchema})),async (_req,res)=>{
 const data=await db.transaction(async trx=>{
   if(!await trx("car_makes").where({id:res.locals.body.make_id,is_active:true}).forShare().first("id")) throw new AppError(400,"Active manufacturer required");
   return (await trx("car_models").insert(res.locals.body).returning(fields))[0];
 });res.status(201).json({success:true,data});
});
router.patch("/admin/car-models/:id",validateParams(idParamSchema),validateBody(z.strictObject({name,is_active:z.boolean()}).partial().refine(v=>Object.keys(v).length>0)),async (_req,res)=>{
 const data=await db.transaction(async trx=>{
   const model=await trx("car_models").where({id:res.locals.params.id}).forUpdate().first();
   if(!model) throw new AppError(404,"Model not found");
   if(res.locals.body.is_active && !await trx("car_makes").where({id:model.make_id,is_active:true}).forShare().first("id")) throw new AppError(409,"Active manufacturer required");
   return (await trx("car_models").where({id:model.id}).update(res.locals.body).returning(fields))[0];
 });res.json({success:true,data});
});
export default router;
