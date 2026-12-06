import type { Session, User } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { authHabilitado, supabase } from '../lib/supabase';

interface AuthContextValue {
  /** true si hay credenciales de Supabase configuradas */
  authHabilitado: boolean;
  session: Session | null;
  user: User | null;
  loading: boolean;
  /** Modo invitado: solo disponible cuando el login no está configurado */
  invitado: boolean;
  entrarComoInvitado: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  enviarCodigoCorreo: (email: string) => Promise<void>;
  verificarCodigoCorreo: (email: string, codigo: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const GUEST_KEY = 'resuelve-invitado';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'El inicio de sesión aún no está configurado. Agrega las credenciales de Supabase en frontend/.env.',
    );
  }
  return supabase;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(authHabilitado);
  const [invitado, setInvitado] = useState<boolean>(() => {
    if (authHabilitado) return false;
    try {
      return sessionStorage.getItem(GUEST_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nuevaSesion) => {
      setSession(nuevaSesion);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const entrarComoInvitado = useCallback(() => {
    if (authHabilitado) return;
    setInvitado(true);
    try {
      sessionStorage.setItem(GUEST_KEY, '1');
    } catch {
      // ignorar
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const { error } = await requireSupabase().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw new Error(error.message);
  }, []);

  const signInWithApple = useCallback(async () => {
    const { error } = await requireSupabase().auth.signInWithOAuth({
      provider: 'apple',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw new Error(error.message);
  }, []);

  const enviarCodigoCorreo = useCallback(async (email: string) => {
    const { error } = await requireSupabase().auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) throw new Error(error.message);
  }, []);

  const verificarCodigoCorreo = useCallback(
    async (email: string, codigo: string) => {
      const { error } = await requireSupabase().auth.verifyOtp({
        email,
        token: codigo,
        type: 'email',
      });
      if (error) throw new Error(error.message);
    },
    [],
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setInvitado(false);
    try {
      sessionStorage.removeItem(GUEST_KEY);
    } catch {
      // ignorar
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authHabilitado,
        session,
        user: session?.user ?? null,
        loading,
        invitado,
        entrarComoInvitado,
        signInWithGoogle,
        signInWithApple,
        enviarCodigoCorreo,
        verificarCodigoCorreo,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.');
  }
  return ctx;
}
