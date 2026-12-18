import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useSession } from '@/context/Session';
import { api } from '@/lib/api';
import { Button, Input, DataState } from '@/components/ui';

export default function Store(){
  const { state } = useSession();
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  if(state.status !== 'success') return <DataState state={state} onRetry={state.reload}>{()=>null}</DataState>;
  if(!state.data) return <Navigate to="/login" replace/>;
  if(state.data.user.role !== 'SELLER') return <h1>Seller account required</h1>;
  const profile = state.data.seller_profile;
  async function save(e: FormEvent<HTMLFormElement>){
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try{
      await api[profile ? 'patch' : 'post']('/seller/profile',{...values,description:values.description || null});
      setMessage('Store profile saved.'); state.reload();
    }catch(error){setMessage(error instanceof Error ? error.message : 'Save failed.');}
    finally{setBusy(false);}
  }
  return <main className="container page stack"><h1>Store profile</h1><p>{profile?.approval_status}</p>
    <form className="stack" onSubmit={save}>
      <Input label="Store name" name="store_name" defaultValue={profile?.store_name} required maxLength={150}/>
      <Input label="Phone" name="phone" defaultValue={profile?.phone} required maxLength={20}/>
      <Input label="Location" name="location" defaultValue={profile?.location} required maxLength={255}/>
      <label>Description<textarea name="description" defaultValue={profile?.description ?? ''}/></label>
      <Button type="submit" loading={busy}>Save store</Button></form><p role="status">{message}</p></main>;
}
