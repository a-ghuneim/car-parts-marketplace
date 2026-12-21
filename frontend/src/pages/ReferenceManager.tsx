import { useState,type FormEvent } from 'react';
import { Button,Input } from '@/components/ui';
import { api } from '@/lib/api';
import ManagementList,{ConfirmAction} from './ManagementList';
interface Entry{id:number;name:string;description?:string|null;is_active:boolean;make_id?:number}
export default function ReferenceManager({title='Categories',path='/admin/categories',description=true}:{title?:string;path?:string;description?:boolean}){
  const [editing,setEditing]=useState<Entry|null>(null),[version,refresh]=useState(0),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const fields=new FormData(e.currentTarget),body={name:fields.get('name'),...(description?{description:fields.get('description')||null}:{})};
    setBusy(true);
    try{if(editing) await api.patch(path+'/'+editing.id,body);else await api.post(path,body);
      setEditing(null);refresh(v=>v+1);setMessage('Saved.');}
    catch(error){setMessage(error instanceof Error?error.message:'Save failed.');}finally{setBusy(false);}
  }
  return <><ManagementList<Entry> title={title} path={path} version={version} filters={{is_active:['true','false']}}
    headings={['Name',...(description?['Description']:[]),'Status']} cells={row=>[row.name,...(description?[row.description]:[]),row.is_active?'Active':'Archived']}
    actions={(row,reload)=><><Button onClick={()=>setEditing(row)}>Edit</Button>
      <ConfirmAction label={(row.is_active?'Archive ':'Restore ')+row.name} onConfirm={async()=>{await api.patch(path+'/'+row.id,{is_active:!row.is_active});reload();}}/></>}/>
    <form key={(editing?.id??'new')+'-'+version} className="stack" onSubmit={save}><h2>{editing?'Edit':'Create'}</h2>
      <Input label="Name" name="name" defaultValue={editing?.name} maxLength={100} required/>
      {description && <Input label="Description" name="description" defaultValue={editing?.description??''}/>}
      <Button type="submit" loading={busy}>Save</Button>{editing && <button type="button" onClick={()=>setEditing(null)}>Cancel</button>}</form><p role="status">{message}</p></>;
}
