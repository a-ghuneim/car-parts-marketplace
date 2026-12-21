import type { Knex } from "knex";
import { AppError } from "../errors/AppError.js";
export function productSummary(db:Knex,sellerId:number){
 return db("products as p").join("categories as c","c.id","p.category_id").join("seller_profiles as s","s.id","p.seller_id")
  .where("p.seller_id",sellerId).select("p.id","p.name","p.part_number","p.price","p.stock","p.image_url",
    db.raw("upper(p.condition) as condition, upper(p.status) as status"),
    db.raw("json_build_object('id',c.id,'name',c.name) as category"),
    db.raw("json_build_object('id',s.id,'store_name',s.store_name,'location',s.location) as seller"));
}
export async function productDetail(db:Knex,sellerId:number,id:number){
 const product=await productSummary(db,sellerId).where("p.id",id).first("p.description","p.condition_notes","p.created_at","p.updated_at");
 if(!product) throw new AppError(404,"Product not found");
 const compatibilities=await db("product_compatibilities as f").join("car_models as m","m.id","f.car_model_id")
  .join("car_makes as b","b.id","m.make_id").where("f.product_id",id)
  .select("f.id","f.car_model_id","m.name as car_model","b.name as car_make","f.year_from","f.year_to").orderBy("f.id");
 return {...product,compatibilities};
}
