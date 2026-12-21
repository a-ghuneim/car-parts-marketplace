import { Router, static as staticFiles } from "express";
import multer from "multer";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { mkdir,rm,writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import db from "../config/database.js";
import { AppError } from "../errors/AppError.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireApprovedSeller } from "../middleware/authorization.middleware.js";
import { databaseIdSchema } from "../validators/common.validator.js";
import { productDetail } from "../services/products.js";

const router=Router(), directory=resolve("uploads");
export const uploads=staticFiles(directory,{index:false,setHeaders:res=>res.setHeader("Cross-Origin-Resource-Policy","cross-origin")});
const parse=multer({limits:{fileSize:5*1024*1024,files:1,fields:1,fieldSize:32768,parts:3}}).single("image");
const year=z.number().int().min(1900).max(32767);
const fit=z.strictObject({car_model_id:databaseIdSchema,year_from:year,year_to:year}).refine(v=>v.year_from<=v.year_to);
const field=(max:number)=>z.string().trim().min(1).max(max).refine(s=>!s.includes("\0"));
const schema=z.strictObject({name:field(200),description:field(16000),category_id:databaseIdSchema,part_number:field(100).nullish(),
 condition:z.enum(["NEW","USED"]),condition_notes:field(16000).nullish(),price:z.string().regex(/^\d{1,8}(\.\d{1,2})?$/).refine(s=>Number(s)>0),
 stock:z.number().int().min(0).max(2147483647),compatibilities:z.array(fit).default([])})
 .refine(v=>v.condition!=="USED"||Boolean(v.condition_notes),"Used parts require condition notes")
 .refine(v=>new Set(v.compatibilities.map(f=>[f.car_model_id,f.year_from,f.year_to].join("/"))).size===v.compatibilities.length,"Duplicate compatibility");
router.post("/",authenticate,requireApprovedSeller,(req,res,next)=>parse(req,res,error=>next(error?new AppError(error.code==="LIMIT_FILE_SIZE"?413:400,"Invalid multipart file or fields"):undefined)),async(req,res)=>{
 let raw:unknown;
 try{raw=JSON.parse(req.body.data);}catch{throw new AppError(400,"Expected product data as JSON");}
 const parsed=schema.safeParse(raw);
 if(!parsed.success) throw new AppError(400,"Invalid product data",z.flattenError(parsed.error).fieldErrors);
 if(!req.file) throw new AppError(400,"Product photograph required");
 let image:Buffer;
 try{
  const photo=sharp(req.file.buffer,{limitInputPixels:32000000});
  if(!["png","jpeg","webp"].includes((await photo.metadata()).format??"")) throw new Error();
  image=await photo.rotate().webp().toBuffer();
 }catch{throw new AppError(400,"Upload a valid JPEG, PNG or WebP photograph");}
 const filename=randomUUID()+".webp",file=resolve(directory,filename);
 const {compatibilities,condition,...values}=parsed.data;
 await mkdir(directory,{recursive:true});
 try{
  const product=await db.transaction(async trx=>{
    const seller=await trx("seller_profiles as s").join("users as u","s.user_id","u.id").where({"s.id":res.locals.sellerId,"s.approval_status":"approved","u.status":"active","u.role":"seller"}).forShare().first("s.id");
    if(!seller) throw new AppError(403,"Approved seller required");
    if(!await trx("categories").where({id:values.category_id,is_active:true}).forShare().first("id")) throw new AppError(400,"Active category required");
    const ids=[...new Set(compatibilities.map(f=>f.car_model_id))];
    const models=await trx("car_models as m").join("car_makes as b","b.id","m.make_id").whereIn("m.id",ids).where({"m.is_active":true,"b.is_active":true}).forShare().select("m.id");
    if(models.length!==ids.length) throw new AppError(400,"Active models and manufacturers required");
    const [{id}]=await trx("products").insert({...values,condition:condition.toLowerCase(),seller_id:seller.id,image_url:"/uploads/"+filename}).returning("id");
    if(compatibilities.length) await trx("product_compatibilities").insert(compatibilities.map(f=>({...f,product_id:id})));
    await writeFile(file,image,{flag:"wx"});
    return productDetail(trx,seller.id,id);
  });res.status(201).json({success:true,data:product});
 }catch(error){await rm(file,{force:true});throw error;}
});
export default router;
