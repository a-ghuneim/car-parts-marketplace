import {useEffect,useRef,useState,type FormEvent} from 'react';
import ReferenceSelect from '@/components/ui/ReferenceSelect';
import { Button,Input } from '@/components/ui';
import { api } from '@/lib/api';
function Compatibility({remove}:{remove:()=>void}){
 const [make,setMake]=useState('');
 return <fieldset><legend>Vehicle compatibility</legend><ReferenceSelect label="Make" path="/car-makes" value={make} onChange={setMake} required/>
 <ReferenceSelect key={make} label="Model" name="model" path={make?'/car-makes/'+make+'/models':''} required/>
 {['from','to'].map(bound=><Input key={bound} label={'Year '+bound} type="number" name={bound} min={1900} max={new Date().getFullYear()+1} required/>)}
 <Button onClick={remove}>Remove vehicle</Button></fieldset>;
}
export default function CreateProduct(){
 const [used,setUsed]=useState(false),[rows,setRows]=useState<number[]>([]),next=useRef(0);
 const [photo,setPhoto]=useState<File|null>(null),[preview,setPreview]=useState('');
 const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>()=>{if(preview) URL.revokeObjectURL(preview);},[preview]);
 function choosePhoto(file:File|null){setPhoto(file);setPreview(file?URL.createObjectURL(file):'');}
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const form=e.currentTarget,fields=new FormData(form);
  if(!photo||photo.size>5*1024*1024){setMessage('Choose a photograph under 5 MB.');return;}
  const payload=new FormData();
  const compatibilities=fields.getAll('model').map((id,i)=>({car_model_id:Number(id),year_from:Number(fields.getAll('from')[i]),year_to:Number(fields.getAll('to')[i])}));
  if(compatibilities.some(f=>f.year_to<f.year_from)){setMessage('End year must follow start year.');return;}
  payload.set('data',JSON.stringify({name:fields.get('name'),description:fields.get('description'),part_number:fields.get('part_number')||null,
   category_id:Number(fields.get('category')),condition:used?'USED':'NEW',condition_notes:fields.get('notes')||null,stock:Number(fields.get('stock')),price:fields.get('price'),compatibilities}));
  payload.set('image',photo);setBusy(true);
  try{await api.post('/products',payload);form.reset();choosePhoto(null);setUsed(false);setRows([]);setMessage('Product created.');}
  catch(error){setMessage(error instanceof Error?error.message:'Product creation failed.');}finally{setBusy(false);}
 }
 return <form className="stack" onSubmit={submit}><h1>Create product</h1>
 <Input label="Name" name="name" required maxLength={200}/><label>Description<textarea name="description" required/></label>
 <ReferenceSelect label="Category" path="/categories" name="category" required/><Input label="Part number" name="part_number" maxLength={100}/>
 <label>Condition <select value={used?'USED':'NEW'} onChange={e=>setUsed(e.target.value==='USED')}><option>NEW</option><option>USED</option></select></label>
 {used && <label>Condition notes<textarea name="notes" required/></label>}
 <Input label="Price" name="price" type="number" step=".01" min=".01" max="99999999.99" required/><Input label="Stock" name="stock" type="number" step="1" min="0" required/>
 <Input label={used?'Photograph of this used part':'Product photograph'} type="file" accept="image/jpeg,image/png,image/webp" required onChange={e=>choosePhoto(e.target.files?.[0]??null)}/>
 {preview && <img src={preview} width={160} alt="Product preview"/>}
 {rows.map(id=><Compatibility key={id} remove={()=>setRows(rows.filter(row=>row!==id))}/>)}<Button onClick={()=>setRows([...rows,next.current++])}>Add compatible vehicle</Button>
 <Button type="submit" loading={busy}>Create product</Button><p role="status">{message}</p></form>;
}
