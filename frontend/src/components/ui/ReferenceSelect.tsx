import { useCallback } from 'react';
import { api } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
interface Props{path:string;label:string;name?:string;value?:string;defaultValue?:string;required?:boolean;onChange?:(value:string)=>void}
export default function ReferenceSelect({path,label,onChange,...fields}:Props){
 const load=useCallback(async(signal:AbortSignal)=>path?(await api.get<{data:{id:number;name:string}[]}>(path,{signal})).data:[],[path]);
 const state=useAsync(load);
 return <label>{label} <select {...fields} onChange={e=>onChange?.(e.target.value)}>
   <option value="">{state.status==='loading'?'Loading…':'Choose '+label.toLowerCase()}</option>
   {state.data?.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select>
   {state.error && <button type="button" onClick={state.reload}>Retry {label}</button>}</label>;
}
