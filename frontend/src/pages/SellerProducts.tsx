import {useState} from 'react';
import ReferenceSelect from '@/components/ui/ReferenceSelect';
import ManagementList from './ManagementList';
interface Product{id:number;name:string;image_url:string;category:{name:string};price:string;stock:number;status:string;condition:string}
export default function SellerProducts(){
 const [category,setCategory]=useState('');
 const origin=new URL(import.meta.env.VITE_API_URL??'/api',location.origin).origin;
 return <><ReferenceSelect label="Category" path="/categories" value={category} onChange={setCategory}/>
 <ManagementList<Product> key={category} title="My listings" path="/seller/products" extraParams={category?{category_id:category}:undefined}
 filters={{condition:['NEW','USED'],status:['ACTIVE','ARCHIVED','REMOVED']}} headings={['Photo','Product','Category','Condition','Price','Stock','Status']}
 cells={p=>[<img src={new URL(p.image_url,origin).href} width={60} alt={p.name}/>,p.name,p.category.name,p.condition,p.price,p.stock,p.status]}/></>;
}
