import { Router } from "express";
import { z } from "zod";
import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import { listPage } from "../services/list.js";
import { validateBody, validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema, paginationSchema } from "../validators/common.validator.js";

const name = z.string().trim().min(1).max(100).refine(s=>!s.includes("\0"));
export function referenceRoutes(path:string,table:string,description=false){
  const router=Router(), admin="/admin/"+path;
  const shape=z.strictObject({name,...(description?{description:z.string().trim().nullish()}:{} )});
  const fields=["id","name","is_active",...(description?["description"]:[])];
  router.get("/"+path,async (_req,res)=>{
    res.json({success:true,data:await db(table).select(fields).where({is_active:true}).orderBy("name")});
  });
  router.get(admin,validateQuery(paginationSchema.extend({search:z.string().max(100).optional(),is_active:z.enum(["true","false"]).optional()})),async (_req,res)=>{
    const {search,is_active,page,limit}=res.locals.query;
    const query=db(table).select(fields).orderBy("name").orderBy("id");
    if(search) query.whereILike("name","%"+search+"%");
    if(is_active) query.where("is_active",is_active==="true");
    res.json(await listPage(query,page,limit));
  });
  router.post(admin,validateBody(shape),async (_req,res)=>{
    const [data]=await db(table).insert(res.locals.body).returning(fields);
    res.status(201).json({success:true,data});
  });
  router.patch(admin+"/:id",validateParams(idParamSchema),validateBody(shape.extend({is_active:z.boolean()}).partial().refine(v=>Object.keys(v).length>0)),async (_req,res)=>{
    const [data]=await db(table).where({id:res.locals.params.id}).update(res.locals.body).returning(fields);
    if(!data) throw new AppError(404,"Record not found");
    res.json({success:true,data});
  });
  return router;
}
const references = Router();
references.use(referenceRoutes("categories","categories",true));
references.use(referenceRoutes("car-makes","car_makes"));
export default references;
