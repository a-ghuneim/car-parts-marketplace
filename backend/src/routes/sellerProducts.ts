import { Router } from "express";
import { z } from "zod";
import db from "../config/database.js";
import { requireApprovedSeller } from "../middleware/authorization.middleware.js";
import { validateParams, validateQuery } from "../middleware/validate.middleware.js";
import { idParamSchema,paginationSchema } from "../validators/common.validator.js";
import { productDetail,productSummary } from "../services/products.js";
import { listPage } from "../services/list.js";
const router=Router();
router.use(requireApprovedSeller);
const filters=paginationSchema.extend({search:z.string().max(200).optional(),category_id:idParamSchema.shape.id.optional(),
 condition:z.enum(["NEW","USED"]).optional(),status:z.enum(["ACTIVE","ARCHIVED","REMOVED"]).optional()});
router.get("/",validateQuery(filters),async (_req,res)=>{
 const {search,category_id,condition,status,page,limit}=res.locals.query;
 const q=productSummary(db,res.locals.sellerId).orderBy("p.id","desc");
 if(search) q.where(b=>b.whereILike("p.name","%"+search+"%").orWhereILike("p.part_number","%"+search+"%"));
 if(category_id) q.where("p.category_id",category_id);
 if(condition) q.where("p.condition",condition.toLowerCase());
 if(status) q.where("p.status",status.toLowerCase());
 res.json(await listPage(q,page,limit));
});
router.get("/:id",validateParams(idParamSchema),async (_req,res)=>{
 res.json({success:true,data:await productDetail(db,res.locals.sellerId,res.locals.params.id)});
});
export default router;
