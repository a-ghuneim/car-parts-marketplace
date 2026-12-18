import ManagementList, { ConfirmAction } from './ManagementList';
import { api } from '@/lib/api';
interface Seller {id:number;store_name:string;location:string;approval_status:string;user:{name:string;email:string;status:string}}
export default function AdminSellers(){
  return <ManagementList<Seller> title="Seller applications" path="/admin/sellers" filters={{approval_status:['PENDING','APPROVED','REJECTED']}}
    headings={['Store','Location','Seller','Email','Account','Approval']} cells={s=>[s.store_name,s.location,s.user.name,s.user.email,s.user.status,s.approval_status]}
    actions={(s,reload)=>['APPROVED','REJECTED'].filter(status=>status!==s.approval_status && (status==='REJECTED'||s.user.status==='ACTIVE')).map(status=>
      <ConfirmAction key={status} label={(status==='APPROVED'?'Approve ':'Reject ')+s.store_name} onConfirm={async()=>{
        await api.patch('/admin/sellers/'+s.id+'/approval',{approval_status:status});reload();
      }}/>)}/>;
}
