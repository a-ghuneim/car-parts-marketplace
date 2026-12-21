import { useCallback, useState, type ReactNode } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { api } from '@/lib/api';
import { Button, Input } from '@/components/ui';
type Row = {id:number};
interface Props<T extends Row>{
  title:string; path:string; filters?:Record<string,string[]>; headings:string[];
  cells:(row:T)=>ReactNode[]; actions?:(row:T,reload:()=>void)=>ReactNode;
  version?:number; extraParams?:Record<string,string>;
}
export default function ManagementList<T extends Row>(props:Props<T>){
  return <ListContent key={props.version} {...props}/>;
}
function ListContent<T extends Row>({title,path,filters={},headings,cells,actions,extraParams}:Props<T>){
  const [page,setPage]=useState(1);
  const [params,setParams]=useState<Record<string,string>>({});
  const query=JSON.stringify({...params,...extraParams,page});
  const load=useCallback((signal:AbortSignal)=>api.get<{data:T[];meta:{total_pages:number}}>(path,{signal,params:JSON.parse(query)}),[path,query]);
  const state=useAsync(load);
  function filter(key:string,value:string){const next={...params}; if(value) next[key]=value; else delete next[key]; setParams(next);setPage(1);}
  return <section className="stack"><h1>{title}</h1><Input label="Search" type="search" value={params.search ?? ''} onChange={e=>filter('search',e.target.value)}/>
    {Object.entries(filters).map(([key,options])=><label key={key}>{key.replaceAll('_',' ')} <select value={params[key] ?? ''} onChange={e=>filter(key,e.target.value)}><option value="">All</option>{options.map(o=><option key={o}>{o}</option>)}</select></label>)}
    {state.status==='loading' && <p role="status">Loading…</p>}
    {state.status==='error' && <p role="alert">{state.error.message} <button onClick={state.reload}>Retry</button></p>}
    {state.data && <>{state.data.data.length===0 ? <p>No results.</p> : <div style={{overflowX:'auto'}}><table><thead><tr>{headings.map(h=><th key={h}>{h}</th>)}{actions && <th>Actions</th>}</tr></thead>
    <tbody>{state.data.data.map(row=><tr key={row.id}>{cells(row).map((v,i)=><td key={i}>{v}</td>)}{actions && <td>{actions(row,state.reload)}</td>}</tr>)}</tbody></table></div>}
    <div><Button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</Button> Page {page} <Button disabled={page>=state.data.meta.total_pages} onClick={()=>setPage(page+1)}>Next</Button></div></>}
  </section>;
}
export function ConfirmAction({label,onConfirm}:{label:string;onConfirm:()=>Promise<void>}){
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  async function submit(){if(!window.confirm(label+'?')) return;setBusy(true);try{await onConfirm();}catch(e){setError(e instanceof Error?e.message:'Update failed.');}finally{setBusy(false);}}
  return <><Button loading={busy} onClick={submit}>{label}</Button>{error && <span role="alert">{error}</span>}</>;
}
