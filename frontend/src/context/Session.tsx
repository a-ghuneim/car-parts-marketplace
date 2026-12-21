import { createContext, useContext, useState, type ReactNode } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { api, ApiError, tokenKey } from '@/lib/api';

import { useNavigate } from 'react-router-dom';

interface Session {
  user: { id: number; name: string; email: string; phone: string | null; role: 'ADMIN' | 'SELLER' | 'CUSTOMER' };
  seller_profile: { store_name: string; location: string; phone: string; description: string | null; approval_status: string } | null;
}

export function dashboardPath(session: Session | null | undefined) {
  if (session?.user.role === 'ADMIN') return '/admin';
  if (session?.user.role === 'SELLER' && session.seller_profile?.approval_status === 'APPROVED') return '/dashboard';
  return null;
}

async function loadSession(signal: AbortSignal) {
  if (!sessionStorage.getItem(tokenKey)) return null;
  try {
    return (await api.get<{ data: Session }>('/auth/me', { signal })).data;
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      sessionStorage.removeItem(tokenKey);
      return null;
    }
    throw error;
  }
}

function useSessionValue(onChange: () => void) {
  const navigate = useNavigate();
  const state = useAsync(loadSession);
  async function login(email: string, password: string) {
    const { data } = await api.post<{ data: Session & { access_token: string } }>('/auth/login', { email, password });
    sessionStorage.setItem(tokenKey, data.access_token);
    onChange();
    return dashboardPath(data);
  }
  function logout() {
    sessionStorage.removeItem(tokenKey);
    onChange();
    navigate('/login', { replace: true });
  }
  return { state, login, logout };
}

const Context = createContext<ReturnType<typeof useSessionValue> | null>(null);

function CurrentSession({ children, onChange }: { children: ReactNode; onChange: () => void }) {
  return <Context.Provider value={useSessionValue(onChange)}>{children}</Context.Provider>;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  return <CurrentSession key={version} onChange={() => setVersion(v => v + 1)}>{children}</CurrentSession>;
}

export function useSession() {
  const session = useContext(Context);
  if (!session) throw new Error('SessionProvider is required');
  return session;
}
