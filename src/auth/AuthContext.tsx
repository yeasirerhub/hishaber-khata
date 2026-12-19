import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useAuth as useClerkAuth, useClerk, useUser } from '@clerk/react';

export const CLERK_KEY = (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined)?.trim() ?? '';
export const hasClerk = CLERK_KEY.length > 0;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  imageUrl: string;
}

interface AuthValue {
  mode: 'demo' | 'clerk';
  isLoaded: boolean;
  isSignedIn: boolean;
  user: AuthUser | null;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  signInDemo: (email: string, name?: string) => void;
  signInWithGoogle: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);
const DEMO_SESSION_KEY = 'aybay-demo-session-v1';

function readDemoSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { email?: string; name?: string };
    if (!parsed.email) return null;
    return {
      id: `demo:${parsed.email}`,
      name: parsed.name || parsed.email.split('@')[0],
      email: parsed.email,
      imageUrl: '',
    };
  } catch {
    return null;
  }
}

function DemoAuthBridge({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => readDemoSession());

  const value = useMemo<AuthValue>(
    () => ({
      mode: 'demo',
      isLoaded: true,
      isSignedIn: Boolean(user),
      user,
      getToken: async () => 'demo-token',
      signOut: async () => {
        localStorage.removeItem(DEMO_SESSION_KEY);
        setUser(null);
      },
      signInDemo: (email, name) => {
        const next: AuthUser = {
          id: `demo:${email}`,
          name: name?.trim() || email.split('@')[0] || 'Demo User',
          email,
          imageUrl: '',
        };
        localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ email: next.email, name: next.name }));
        setUser(next);
      },
      signInWithGoogle: async () => {
        const next: AuthUser = {
          id: 'demo:demo@aybay.app',
          name: 'Demo User',
          email: 'demo@aybay.app',
          imageUrl: '',
        };
        localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ email: next.email, name: next.name }));
        setUser(next);
      },
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function ClerkAuthBridge({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useUser();
  const clerk = useClerk();

  const value = useMemo<AuthValue>(
    () => ({
      mode: 'clerk',
      isLoaded,
      isSignedIn: Boolean(isSignedIn),
      user: user
        ? {
            id: user.id,
            name: user.fullName || user.firstName || user.primaryEmailAddress?.emailAddress?.split('@')[0] || 'Hishaber Khata user',
            email: user.primaryEmailAddress?.emailAddress ?? '',
            imageUrl: user.imageUrl ?? '',
          }
        : null,
      getToken: async () => getToken(),
      signOut: async () => {
        await clerk.signOut();
      },
      signInDemo: () => {},
      signInWithGoogle: async () => {},
    }),
    [isLoaded, isSignedIn, user, getToken, clerk],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return hasClerk ? <ClerkAuthBridge>{children}</ClerkAuthBridge> : <DemoAuthBridge>{children}</DemoAuthBridge>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
