import { createContext,useContext,useEffect,useState,type ReactNode } from 'react';
import { useSession } from './Session';
export interface CartLine {product_id:number;quantity:number}
const prefix='partline.cart.',guest=prefix+'guest';
const positive=(value:number)=>Number.isSafeInteger(value)&&value>0;
function merge(lines:CartLine[]){
 const quantities=new Map<number,number>();
 for(const row of lines){
   if(!row || !positive(row.product_id)||!positive(row.quantity)) continue;
   quantities.set(row.product_id,Math.min(Number.MAX_SAFE_INTEGER,(quantities.get(row.product_id)??0)+row.quantity));
 }
 return Array.from(quantities,([product_id,quantity])=>({product_id,quantity}));
}
function read(key:string):CartLine[]{
 const raw=localStorage.getItem(key);
 if(!raw) return [];
 try{const rows=JSON.parse(raw);return Array.isArray(rows)?merge(rows):[];}catch{return [];}
}
function useCartState(key:string|null){
 const [lines,setLines]=useState<CartLine[]>([]),[error,setError]=useState('');
 useEffect(()=>{
  if(!key) return;
  function load(){
   try{
    let cart=read(key!);
    if(key!==guest && localStorage.getItem(guest)){
      cart=merge([...cart,...read(guest)]);
      localStorage.setItem(key!,JSON.stringify(cart));localStorage.removeItem(guest);
    }
    setLines(cart);
   }catch{setError('Cart storage is unavailable.');}
  }
  load();const listener=(event:StorageEvent)=>{if(event.key===key || event.key===null) load();};
  window.addEventListener('storage',listener);return ()=>window.removeEventListener('storage',listener);
 },[key]);
 function change(update:(current:CartLine[])=>CartLine[]){
   if(!key) throw new Error('Cart is unavailable for this account.');
   const next=update(read(key));localStorage.setItem(key,JSON.stringify(next));setLines(next);
 }
 function quantity(id:number,value:number,stock:number,add:boolean){
   change(current=>{
    const existing=current.find(r=>r.product_id===id);
    const total=value+(add?(existing?.quantity??0):0);
    if(!positive(id)||!positive(value)||!positive(total)||!Number.isSafeInteger(stock)||total>stock) throw new Error('Quantity exceeds available stock or is invalid.');
    return [...current.filter(r=>r.product_id!==id),{product_id:id,quantity:total}];
   });
 }
 return {lines,error,available:Boolean(key),add:(id:number,value:number,stock:number)=>quantity(id,value,stock,true),
  update:(id:number,value:number,stock:number)=>quantity(id,value,stock,false),remove:(id:number)=>change(rows=>rows.filter(r=>r.product_id!==id)),clear:()=>change(()=>[])};
}
const Context=createContext<ReturnType<typeof useCartState>|null>(null);
function CurrentCart({storageKey,children}:{storageKey:string|null;children:ReactNode}){
 const value=useCartState(storageKey);return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function CartProvider({children}:{children:ReactNode}){
 const {state}=useSession();
 const user=state.data?.user;
 const key=state.status!=='success'?null:!user?guest:user.role==='CUSTOMER'?prefix+'customer.'+user.id:null;
 return <CurrentCart key={key??'unavailable'} storageKey={key}>{children}</CurrentCart>;
}
export function useCart(){const cart=useContext(Context);if(!cart) throw new Error('CartProvider required');return cart;}
