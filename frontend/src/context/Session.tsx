import { createContext, useContext, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAsync } from '@/hooks/useAsync';
import { api, ApiError, tokenKey } from '@/lib/api';

interface Session {
  user: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: 'ADMIN' | 'SELLER' | 'CUSTOMER';
  };
  seller_profile: {
    store_name: string;
    location: string;
    phone: string;
    description: string | null;
    approval_status: string;
  } | null;
}

export function dashboardPath(session: Session | null | undefined) {
  if (session?.user.role === 'ADMIN') {
    return '/admin';
  }
  if (session?.user.role === 'SELLER' && session.seller_profile?.approval_status === 'APPROVED') {
    return '/dashboard';
  }
  return null;
}

async function loadSession(signal: AbortSignal) {
  if (!sessionStorage.getItem(tokenKey)) {
    return null;
  }

  try {
    const { data } = await api.get<{ data: Session }>('/auth/me', { signal });
    return data;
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
    const { data: session } = await api.post<{ data: Session & { access_token: string } }>('/auth/login', {
      email,
      password,
    });
    sessionStorage.setItem(tokenKey, session.access_token);
    onChange();
    return dashboardPath(session);
  }

  function logout() {
    sessionStorage.removeItem(tokenKey);
    onChange();
    navigate('/login', { replace: true });
  }
  return { state, login, logout };
}

const SessionContext = createContext<ReturnType<typeof useSessionValue> | null>(null);

function CurrentSession({ children, onChange }: { children: ReactNode; onChange: () => void }) {
  const session = useSessionValue(onChange);
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [sessionVersion, setSessionVersion] = useState(0);

  // Signing in or out starts fresh with the token now in sessionStorage.
  return (
    <CurrentSession key={sessionVersion} onChange={() => setSessionVersion((version) => version + 1)}>
      {children}
    </CurrentSession>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('SessionProvider is required');
  return session;
}
