import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAsync } from '@/hooks/useAsync';
import { api, ApiError } from '@/lib/api';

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
  try {
    const { data } = await api.get<{ data: Session }>('/auth/me', { signal });
    return data;
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) {
      return null;
    }
    throw error;
  }
}

function useSessionValue(onChange: () => void) {
  const navigate = useNavigate();
  const state = useAsync(loadSession);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  async function login(email: string, password: string) {
    const { data: session } = await api.post<{ data: Session }>('/auth/login', {
      email,
      password,
    });
    onChange();
    return dashboardPath(session);
  }

  async function logout() {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    setLogoutError('');
    try {
      await api.post<void>('/auth/logout', undefined);
      onChange();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('Unable to log out. Please try again.');
    } finally {
      setIsLoggingOut(false);
    }
  }
  return { state, login, logout, isLoggingOut, logoutError };
}

const SessionContext = createContext<ReturnType<typeof useSessionValue> | null>(null);

function CurrentSession({ children, onChange }: { children: ReactNode; onChange: () => void }) {
  const session = useSessionValue(onChange);
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [sessionVersion, setSessionVersion] = useState(0);
  const sessionChannel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    // Remove the browser-stored token left by older versions of the app.
    try {
      sessionStorage.removeItem('partline.access-token');
    } catch {
      // Cookie authentication can continue if browser storage is blocked.
    }

    if (typeof BroadcastChannel === 'undefined') {
      return;
    }

    // The browser shares the cookie across tabs. Tell other tabs to reload their user.
    const channel = new BroadcastChannel('partline.session');
    sessionChannel.current = channel;
    channel.addEventListener('message', () => setSessionVersion((version) => version + 1));

    return () => {
      sessionChannel.current = null;
      channel.close();
    };
  }, []);

  function refreshSession() {
    setSessionVersion((version) => version + 1);
    sessionChannel.current?.postMessage('session-changed');
  }

  return (
    <CurrentSession key={sessionVersion} onChange={refreshSession}>
      {children}
    </CurrentSession>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('SessionProvider is required');
  return session;
}
