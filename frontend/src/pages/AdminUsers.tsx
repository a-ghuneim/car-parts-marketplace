import { useState } from 'react';
import ManagementList, { ConfirmAction } from './ManagementList';
import { api } from '@/lib/api';
interface User {id:number;name:string;email:string;role:string;status:string}
export default function AdminUsers(){
  const [message,setMessage]=useState('');
  return <><ManagementList<User> title="Users" path="/admin/users" filters={{role:['CUSTOMER','SELLER','ADMIN'],status:['ACTIVE','SUSPENDED']}}
    headings={['Name','Email','Role','Status']} cells={u=>[u.name,u.email,u.role,u.status]}
    actions={(u,reload)=>u.role!=='ADMIN' && <ConfirmAction label={(u.status==='ACTIVE'?'Suspend ':'Reactivate ')+u.name} onConfirm={async()=>{
      await api.patch('/admin/users/'+u.id+'/status',{status:u.status==='ACTIVE'?'SUSPENDED':'ACTIVE'});
      setMessage('Updated '+u.name);reload();
    }}/>}/><p role="status">{message}</p></>;
}
