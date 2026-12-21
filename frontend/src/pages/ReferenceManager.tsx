import { useState,type FormEvent } from 'react';
import { Button,Input } from '@/components/ui';
import { api } from '@/lib/api';
import ManagementList,{ConfirmAction} from './ManagementList';
import ReferenceSelect from '@/components/ui/ReferenceSelect';
interface Entry{id:number;name:string;description?:string|null;is_active:boolean;make_id?:number}
export default function ReferenceManager({title='Categories',path='/admin/categories',description=true}:{title?:string;path?:string;description?:boolean}){
  const [editing,setEditing]=useState<Entry|null>(null),[version,refresh]=useState(0),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const models = path.endsWith('/car-models');
  const [make,setMake]=useState('');
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const fields=new FormData(e.currentTarget),body={name:fields.get('name'),...(description?{description:fields.get('description')||null}:{})};
    const payload=models && !editing ? {...body,make_id:Number(fields.get('make_id'))}:body;
    setBusy(true);
    try{if(editing) await api.patch(path+'/'+editing.id,payload);else await api.post(path,payload);
      setEditing(null);refresh(v=>v+1);setMessage('Saved.');}
    catch(error){setMessage(error instanceof Error?error.message:'Save failed.');}finally{setBusy(false);}
  }
  return <>{models && <ReferenceSelect path="/car-makes" label="Filter by manufacturer" value={make} onChange={setMake}/>}
    <ManagementList<Entry> key={make} title={title} path={path} version={version} extraParams={make?{make_id:make}:undefined} filters={{is_active:['true','false']}}
    headings={['Name',...(description?['Description']:[]),'Status']} cells={row=>[row.name,...(description?[row.description]:[]),row.is_active?'Active':'Archived']}
    actions={(row,reload)=><><Button onClick={()=>setEditing(row)}>Edit</Button>
      <ConfirmAction label={(row.is_active?'Archive ':'Restore ')+row.name} onConfirm={async()=>{await api.patch(path+'/'+row.id,{is_active:!row.is_active});reload();}}/></>}/>
    <form key={(editing?.id??'new')+'-'+version} className="stack" onSubmit={save}><h2>{editing?'Edit':'Create'}</h2>
      <Input label="Name" name="name" defaultValue={editing?.name} maxLength={100} required/>
      {description && <Input label="Description" name="description" defaultValue={editing?.description??''}/>}
      {models && !editing && <ReferenceSelect label="Manufacturer" name="make_id" path="/car-makes" required/>}
      <Button type="submit" loading={busy}>Save</Button>{editing && <button type="button" onClick={()=>setEditing(null)}>Cancel</button>}</form><p role="status">{message}</p></>;
}
